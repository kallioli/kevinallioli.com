---
translationKey: "zabctl"
title: "zabctl"
type: projects
weight: 25
description: "A Zabbix command-line client built to be driven by AI agents as well as people: short commands, TSV output, no secret ever printed."
status: "Active since 2026 - Zabbix 6.4 to 8.0"
icons: [rust, zabbix]
tags: ["Zabbix", "Rust", "CLI", "AI agents"]
points:
  - "Monitoring, operations and administration in short commands"
  - "TSV or line-by-line JSON output, capped lists"
  - "Secrets read from stdin or a variable, never printed"
  - "Covers every zabbix-cli 3.7.1 command"
facts:
  - key: "code"
    value: "github.com/kallioli/zabctl"
    url: "https://github.com/kallioli/zabctl"
  - key: "license"
    value: "MIT"
  - key: "language"
    value: "Rust, one binary per platform"
  - key: "role"
    value: "Author and maintainer"
links:
  - label: "github.com/kallioli/zabctl"
    url: "https://github.com/kallioli/zabctl"
---

A coding agent that queries Zabbix needs short, predictable output, not a
web page or a multi-megabyte JSON document. zabctl exposes the Zabbix API
as brief commands, with TSV output and one header line, and capped lists
that warn on stderr when the limit is reached.

```console
$ zabctl problems --severity high
eventid	time	sev	ack	host	problem
4211	2026-11-30T20:49:49Z	high	no	db01	Space on /var is critically low (used > 90%)
```

## What it covers

- **Monitoring**: problems, events, items, history and hourly trends, with
  one-line summaries.
- **Operations**: acknowledge, comment, close, change severity, suppress,
  maintenance windows.
- **Administration**: hosts and interfaces (agent, SNMP v1 to v3, IPMI,
  JMX), groups, templates, macros, proxies, users and permissions,
  configuration export and import.
- **Escape hatch**: `zabctl call <method> '<json>'` reaches any API method.

It covers every command of
[zabbix-cli](https://github.com/unioslo/zabbix-cli) 3.7.1. Targets Zabbix
6.4 and later (7.0 for proxies), developed against 7.4 and tested against
8.0.

## Built not to leak

Macro values, passwords and SNMP communities are passed on stdin (`-`) or
through a variable (`env:VAR`) and are never printed. Mass writes have
`--dry-run`, and linking a template or changing groups only adds or
removes what is named, never replacing a whole list. There is no config
file: the URL and token come from the environment, and several instances
are picked with `-i`.
