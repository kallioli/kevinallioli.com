---
title: "MCP servers for OpenStack and Infomaniak"
type: projects
translationKey: "mcp-servers"
weight: 30
description: "Two Model Context Protocol servers that give AI assistants controlled access to the OpenStack and Infomaniak APIs, with an admin portal."
status: "Active since 2026 - unofficial projects"
icons: [openstack, claude]
points:
  - "About 1,800 operations per server, exposed as six tools"
  - "Scoped tokens, read-only mode, IP allowlist, expiry"
  - "Explicit confirmation of destructive actions"
  - "One amd64 and arm64 container image, state in SQLite"
facts:
  - key: "openstack"
    value: "github.com/kallioli/openstack-mcp-server"
    url: "https://github.com/kallioli/openstack-mcp-server"
  - key: "infomaniak"
    value: "github.com/kallioli/infomaniak-mcp-server"
    url: "https://github.com/kallioli/infomaniak-mcp-server"
  - key: "licence"
    value: "MIT"
  - key: "stack"
    value: "TypeScript, one amd64 and arm64 container image, SQLite"
  - key: "role"
    value: "Author and maintainer"
links:
  - label: "openstack-mcp-server"
    url: "https://github.com/kallioli/openstack-mcp-server"
  - label: "infomaniak-mcp-server"
    url: "https://github.com/kallioli/infomaniak-mcp-server"
---

An AI assistant becomes useful in operations when it can read the real
state of the infrastructure, and dangerous when it can change it without
guardrails. These two MCP servers look for the right point between the
two.

## What they do

**OpenStack.** About 1,800 operations across 13 services (Nova, Neutron,
Cinder, Glance, Keystone, Swift, Octavia, Designate, Placement, Manila,
Magnum, Heat, Barbican), several clouds and projects on one server.
Keystone authentication, token caching, the service catalog and
microversions are handled by the server.

**Infomaniak.** About 1,800 operations of the Infomaniak API: domains and
DNS, hosting, kDrive, mail, kSuite, Public Cloud, Swiss Backup. Several
accounts and organisations on one server.

In both cases the assistant sees six tools rather than one tool per
endpoint, and every call is validated against the catalog.

## The guardrails

MCP tokens with read-only mode, allowed services, IP allow-list and
expiry. OAuth sign-in through an identity provider, with rules per user,
e-mail or domain. Deletions and destructive actions need the user's
explicit confirmation; on OpenStack, Keystone policies apply on top of
everything else.

A web admin portal, in English and French, guides the first setup and
then manages everything without a restart.

Unofficial projects, not affiliated with the OpenInfra Foundation or
Infomaniak.
