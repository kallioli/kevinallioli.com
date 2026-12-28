---
title: "Zabbix proxy for Windows"
type: projects
translationKey: "zabbix-proxy-windows"
weight: 20
description: "The Zabbix proxy built natively for Windows and shipped as an MSI: a Windows service, no Linux VM to maintain on site."
status: "Active since 2026 - Zabbix 8.0 LTS and 7.4"
icons: [zabbix]
points:
  - "Each worker becomes a thread of a single process"
  - "Native ICMP, SNMP v1/v2c/v3 authPriv, SNMP traps"
  - "SQLite buffer in WAL mode"
  - "CI on Windows Server 2022 and 2025, AddressSanitizer, MSI"
facts:
  - key: "code"
    value: "github.com/kallioli/zabbix-proxy-windows"
    url: "https://github.com/kallioli/zabbix-proxy-windows"
  - key: "licence"
    value: "AGPL-3.0, like Zabbix"
  - key: "deliverable"
    value: "x64 MSI and SHA256SUMS"
  - key: "role"
    value: "Author and maintainer"
links:
  - label: "github.com/kallioli/zabbix-proxy-windows"
    url: "https://github.com/kallioli/zabbix-proxy-windows"
---

Zabbix ships its proxy for Linux only. When the site you need to monitor
has a Windows server and nothing else, the choice is a Linux VM you must
now maintain, WSL, or no proxy at all. This project builds the official
proxy source for Windows and installs it as a regular Windows service.

Unofficial community build, not affiliated with Zabbix SIA.

## What works

Active and passive proxy with SQLite buffer, agent, simple, trapper and
HTTP agent checks, native ICMP ping (Windows API, no fping, no
elevation), SNMP v1, v2c and v3 authPriv, SNMP traps, SSH, ODBC and LDAP
checks, JavaScript preprocessing. VMware monitoring is built but not yet
tested against a live vCenter. IPMI is supported on the 8.0 series, tested
against a simulator but not yet on real hardware.

## How

The code stays upstream Zabbix, changed only where Windows requires it.
On Unix the proxy forks one process per worker; here each worker is a
thread of a single process. That one decision drives most of the port:
shared memory becomes heap memory, locks map onto Windows synchronisation
primitives, internal IPC moves from Unix sockets to loopback TCP, and the
SQLite buffer runs in WAL mode so the syncer threads do not block each
other.

The repository does not copy Zabbix. Like a distribution package, it
holds the pinned upstream version, the added files and a series of
patches, one per topic. Reading `patches/` tells you exactly what the
port changes.

## The proof

GitHub Actions builds the proxy and tests it on Windows Server 2022 and
2025: install, service start and stop, upgrade, end-to-end collection
against a stand-in server, and the full proxy under AddressSanitizer. A
weekly workflow checks every new upstream release, so a breaking change
shows up before release day.
