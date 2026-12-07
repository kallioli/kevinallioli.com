---
title: "About"
translationKey: "about"
description: "Cloud & DevOps architect in Geneva. Thirteen years of infrastructure, five of them running OpenStack past 5,000 servers, signed cloud images and open source tooling."
---

I am a Cloud & DevOps architect. For thirteen years I have designed, built
and operated infrastructure, and for five of those years I ran OpenStack
clouds of more than 5,000 servers. I like carrying a project end to end:
understand the need, design, automate, then run what was built.

## What I do

**Operate OpenStack at scale.** Nova, Neutron, Cinder, Keystone, Placement,
and what carries them: the database, the message queue, the storage.
Upgrades in production, level 3 incidents, the ones with no documentation
page, and the weak signals that come before them.

**Automate.** Ansible, OpenTofu and Terraform for multi-cloud clusters,
GitLab CI and GitHub Actions for build and deployment pipelines.
Reversibility is settled before the migration, not after.

**Build system images.** The layer almost nobody looks at and everything
else inherits from. Reproducible builds, signatures, automated boot tests.
That is what [Open Image Cloud](/en/projects/open-image-cloud/) is about.

**Run the rest of the estate.** Proxmox, VMware and Hyper-V for
virtualisation; Zabbix, Grafana and Prometheus for monitoring; Microsoft
365, hybrid Exchange, Entra ID and Windows Server on the enterprise side.
A customer almost never lives on a single technology.

**Connect AI to operations.** I write open source MCP servers that give AI
assistants controlled access to infrastructure APIs: scoped tokens,
read-only mode, explicit confirmation of destructive actions. The agent
saves time; it does not decide alone.

**Teach.** I created Infomaniak's Public Cloud Foundational certification
and its demonstration videos. I design and run AWS, Docker, OpenStack,
DevOps and Linux courses.

## Career

I am now a Cloud and Managed Services engineer at Cheops Technology
Switzerland, in Plan-les-Ouates: Microsoft 365 migrations, VMware and
Windows Server environments, privileged access management.

Before that, for five years at Infomaniak, as Solutions Architect and
Cloud Expert, I operated and evolved OpenStack environments of more than
5,000 servers. Upgrades, scale-up, level 3 incidents, multi-cloud clusters
driven by Terraform and Ansible. At that scale the official documentation
describes the procedure; it does not describe what happens when the
procedure meets what is already there. That gap is what interests me. I
also designed the system images those machines boot on.

Alongside, since 2017, I have worked as an independent systems engineer
under the StackOps name: a Zabbix monitoring platform, self-hosted
internal infrastructure, training.

Before Geneva, I was a technical architect in Paris, at ANEO and then
Arismore: OpenStack private cloud, AWS projects, portability and
reversibility studies, on assignments at Médiamétrie, La Poste and
Monoprix.

## What I publish

[Open Image Cloud](/en/projects/open-image-cloud/) publishes more than
thirty cloud images for OpenStack and Proxmox: Linux distributions,
FreeBSD, Talos, Flatcar, OPNsense and OpenStack service images. They are
built reproducibly on GitHub Actions, signed with keyless cosign, and
shipped with their provenance. You can verify what you boot without having
to trust me.

The [Zabbix proxy for Windows](/en/projects/zabbix-proxy-windows/) ports a
Unix-only component to a native Windows service, with its test pipeline
and MSI installer.

The [MCP servers](/en/projects/mcp-servers/) for OpenStack and the
Infomaniak API connect AI assistants to infrastructure, with an admin
portal to decide who may do what.

## Upstream

Fixing a problem at home solves it once; fixing it upstream solves it for
everyone. I contribute to OpenStack under the Gerrit account `kallioli`
since 2026: modernisation (Python 3.14, Django 6.0) and security fixes on
Horizon, and on openstacksdk.

The [contributions register](/en/contributions/) says it as it is: merged
changes, changes in review, abandoned ones, with a link to each review.

## What I believe

Sovereignty is not declared, it is verified. Infrastructure you cannot
rebuild from source is not sovereign, whatever country the datacentre sits
in. Geography is a condition; it has never been a proof.

## Outside work

A homelab that serves as my R&D lab, AI models running locally, 3D
printing (Prusa MK4S and Bambu Lab, multi-material, custom models) and
running, as a former marathoner.

## Write

By email: [kevin@etik.com](mailto:kevin@etik.com). The code is on
[GitHub](https://github.com/kallioli), the reviews on
[Gerrit](https://review.opendev.org/q/owner:kallioli), the career on
[LinkedIn](https://www.linkedin.com/in/kevin-allioli).
