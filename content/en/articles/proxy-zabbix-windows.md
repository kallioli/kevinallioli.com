---
title: "Porting the Zabbix proxy to Windows: from processes to threads"
date: 2026-12-17
draft: false
description: "A Zabbix proxy on a Windows server, with no Linux VM next to it. How I ported it, from processes to threads."
pillar: "Monitoring"
tags: ["zabbix", "windows", "monitoring", "porting", "msi"]
---

Zabbix only ships its proxy for Linux. On paper that is not a problem: you
drop a small Linux VM on the site and forget about it.

Reality is often quite different. Some companies deploy nothing but
Microsoft. Others have nobody in-house who knows Linux, or are simply
reluctant to install another operating system.

In those cases, a Zabbix proxy on Linux can quickly become a problem. You end
up deploying a machine that nobody will maintain, that gets forgotten, and
sometimes abandoned.

So I wanted to find out whether the real Zabbix proxy, built from the
official source code, could run as a normal Windows service, installed from
an MSI. [The result is on GitHub](/en/projects/zabbix-proxy-windows/). Here
is how it works, and where it still falls short.

![On-site devices report to the Zabbix proxy installed on the site's Windows server, which keeps the data in a SQLite buffer and sends it in batches to the Zabbix server, at the provider or in the cloud.](img/articles/proxy-zabbix-windows/en-position-proxy.svg "The proxy collects on site and forwards to the Zabbix server. Icons: selfh.st/icons, CC BY 4.0.")

> Unofficial community build, not affiliated with Zabbix SIA.

## The real problem: `fork()`

On Linux, the proxy is not one program, it is a family. A main process starts,
then uses `fork()` to create one process per kind of work: pollers, trappers,
pingers, syncers, preprocessors, etc. They all share caches in shared memory
and talk to each other over Unix sockets.

Windows has no `fork()`. You can emulate it, but it is slow and fragile, and I
did not want to build on that. I made a different architecture choice: **every
worker becomes a thread, inside a single process**. Once that choice is made,
most of the rest follows on its own.

![On Linux, the main zabbix_proxy process forks one process per kind of worker; they share memory, talk over Unix sockets and ping through fping. In the Windows port, a single service holds one thread per worker, shares the heap, talks over local TCP, uses the Windows ICMP API and a SQLite buffer in WAL mode.](img/articles/proxy-zabbix-windows/en-processus-threads.svg "Same Zabbix code, two execution models. Icons: selfh.st/icons, CC BY 4.0.")

In practice:

- **Shared memory goes away.** Threads in the same process already see the
  same memory. Shared segments become ordinary allocations, and Unix locks
  are replaced by Windows ones.
- **Unix sockets become local TCP.** Zabbix's internal protocol does not
  change, only the transport does.
- **No more `fping`.** On Linux, Zabbix hands pings off to it, with elevated
  rights. Here the proxy talks to the Windows ICMP API directly. No extra
  binary, no elevation.
- **SQLite switches to WAL mode.** That is the buffer where the proxy keeps
  data before sending it. With threads, several syncers write to the same
  database at once, and the default mode made them wait for each other.

On that last point, tests were run with the following setup:

- **Machine**: development workstation, NVMe disk.
- **Load**: six concurrent trapper streams.
- **Repetitions**: two runs.

Here are the results:

| Measurement | WAL, compared to the default mode |
| --- | --- |
| Draining the queue | 2.7 times faster |
| Incoming data absorbed | 3 times more |

The proxy also keeps `synchronous=OFF`, Zabbix's own default for SQLite. With
`synchronous=NORMAL`, the throughput of a single sender dropped by roughly
half. The trade-off: in a power cut, the last writes can be lost.

## Why not just fork Zabbix?

The first instinct would be to copy the Zabbix code into a repository and
change it. It is tempting. Except that it soon becomes unmanageable, from the
very first new release: you have to rewrite everything, rework everything.

So I took inspiration from the way Linux distributions work. The repository
does not contain Zabbix. It holds the number of the upstream version it
targets, the files I add, and my changes as patches, one per topic:

```text
0001-build-msvc-makefiles.patch
0002-platform-headers.patch
0003-threads-instead-of-fork.patch
0004-shared-memory-and-locks.patch
0005-ipc-over-loopback.patch
0006-icmp-windows-api.patch
0007-snmp-ssh.patch
0008-sqlite-wal.patch
0009-portability-fixes.patch
0010-ipmi.patch
0011-vmware-per-thread-state.patch
```

If you want to know exactly what changes, you read that folder, and that is
all. For a new release, the patches are reapplied and the
conflicts resolved one by one. And to avoid finding out on release day, a workflow runs
every week against the latest published version: if a change in Zabbix breaks
a patch, it shows up first.

## What works, and what does not

| Feature | Status |
|---|---|
| Active and passive proxy, SQLite buffer | Yes |
| Agent, simple, trapper and HTTP agent checks | Yes |
| Native ICMP ping, no fping, no elevation | Yes |
| SNMP v1, v2c, v3 authPriv (SHA and AES) | Yes, numeric OIDs |
| SNMP traps (`snmptrapd` service included) | Yes |
| SSH, ODBC, LDAP | Yes |
| Preprocessing, including JavaScript | Yes |
| IPMI 1.5 and 2.0 (8.0 series only) | Yes, tested on a simulator, not on real hardware |
| VMware monitoring | Compiled, not yet tested against a real vCenter |

I would rather be honest: VMware has never seen a real vCenter, and IPMI
has only run against a simulator. If that is what you need, test it before you
rely on it.

On the testing side, CI runs on Windows Server 2022 and 2025: install, start,
stop, upgrade, end-to-end collection, and the whole proxy under
AddressSanitizer to catch memory errors. Two series are currently
maintained: Zabbix 8.0 LTS and 7.4. The proxy version has to match your server's.

## Installation

```powershell
msiexec /i zabbix_proxy-8.0.1-x64.msi SERVER=zabbix.example.com HOSTNAME=proxy-site-a /qn
Start-Service "Zabbix Proxy"
```

You can also install it from Windows Explorer, by double-clicking the MSI. The
wizard asks for the Zabbix server address, the proxy name and the listening
port.

All that is left is to declare `proxy-site-a` as an active proxy on the server
and assign it some hosts. The configuration lives in
`%ProgramFiles%\Zabbix Proxy`, the logs and the buffer in
`%ProgramData%\Zabbix Proxy`. An upgrade keeps your `zabbix_proxy.conf`.

The binary is not signed yet. Until it is, check it against the release's
`SHA256SUMS` file.

## What next

The code, the patches and the MSIs are on
[github.com/kallioli/zabbix-proxy-windows](https://github.com/kallioli/zabbix-proxy-windows).

What would help me most is feedback from real deployments, especially on large
SNMP fleets or with VMware. If you install it somewhere, tell me what breaks.
