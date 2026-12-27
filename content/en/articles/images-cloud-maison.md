---
title: "Why I build my own cloud images"
date: 2026-12-27
draft: false
slug: "building-my-own-cloud-images"
description: "The distributions' official images are good. What is missing is everything you redo around them at each release, and proof of where they come from."
pillar: "System images"
tags: ["system images", "supply chain", "cosign", "openstack", "proxmox"]
robots: "noindex, nofollow"
build:
  list: never
sitemap:
  disable: true
---

Debian, Rocky Linux and Ubuntu publish good cloud images. So why do I spend
time building others?

Not because theirs are bad. Because I kept redoing the same work around them,
and because there are questions an official image does not answer.

I designed system images at Infomaniak, on OpenStack environments of more
than 5,000 servers. Since 2022 I have also been building some in public, with
[Open Images](/en/projects/open-image-cloud/): more than thirty images for
OpenStack and Proxmox, signed and tested. Here is what I get out of it, and
what it costs me.

## The work you redo at every release

Take an official image and put it on your cloud. Usually, this is what is
left to do:

1. add the guest agent (`qemu-guest-agent`) when it is missing;
2. adapt the cloud-init configuration to the platform;
3. set the Glance properties: distribution, disk bus, firmware;
4. check that the instance boots, gets its SSH key, grows its disk and
   resolves names.

None of it is hard. Then the distribution ships a new version, and you start
again. With one image, that is fine. With thirty, it is not.

And every cloud operator redoes this work in their own corner, with their own
variations. That is what I wanted to stop: do it once, in public, with the
recipes where everyone can read them.

## What a checksum does not tell you

An official image is a file, a checksum and, depending on the distribution, a
signature of that checksum.

The checksum proves that your file is the one that was published. It does not
say which machine built it, from what, or what was changed along the way.

For a workstation, that is enough for me. For a fleet, the question "where
does this image come from?" ends up being asked, and it is better to have the
answer before the audit than after the incident.

So every version I publish comes with a `MANIFEST.json`:

```jsonc
{
  "version":      "<version>",
  "sha256":       "…",
  "upstream_url": "<the official image it started from>",
  "built_at":     "2026-…Z",
  "commit":       "<revision of the build repository>",
  "build_url":    "https://github.com/…/actions/runs/…",
  "builder_tool": "libguestfs",
  "builder":      { "image": "<build container>", "digest": "sha256:…" }
}
```

The starting image, the commit, the CI run, the build container: it is all
written down, and it can all be checked.

![The Open Images pipeline in five steps: official image, customisation, boot in QEMU, signature and publication, then boot on a real OpenStack. A failure in QEMU blocks the publication. A failure on OpenStack comes after the publication and marks the release as failed.](img/articles/images-cloud-maison/en-chaine.svg "The path of a customised image. The last test comes after publication, which is not ideal.")

## A signature with no key to keep

I sign the images with [cosign](https://docs.sigstore.dev/), without a private
key. The signature is tied to the identity of the GitHub workflow that built
the image. So I have no key to store, and none to lose.

To verify an image whose filename is in `$F`:

```bash
cosign verify-blob "$F" --bundle "$F.bundle" --new-bundle-format \
  --certificate-identity-regexp '^https://github.com/open-img-cloud/\.github/\.github/workflows/build-(libguestfs|dib|nix-flake|freebsd)-image\.yml@' \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
```

The detail that matters is in the regular expression. It points to the shared
build workflow, not to the image's repository. A repository using its own
build recipe would not pass this check.

## The same policy everywhere

The images that use cloud-init share the same policy:

```yaml
datasource_list: ['ConfigDrive', 'OpenStack', 'NoCloud', 'None']
disable_root: true
ssh_pwauth: false
preserve_hostname: false
```

No root login, no SSH passwords, and the config drive read first because it
does not depend on the network. None of these settings is original. The point
is to find them identical on a Rocky Linux and on an Alpine.

A few images do not use cloud-init, such as Talos, Flatcar or OPNsense. They
have their own rules, and their own tests.

## Testing for real, and what it taught me

Before publication, the customised images boot in QEMU. If cloud-init does not
make it to the end, nothing is published.

Then a second test boots an instance on a real OpenStack. It checks the SSH
key, DNS, the hostname, disk growth, the guest agent and IPv6. Both automated
tests only date from May 2026, while the project has existed since 2022. I
should have started there.

Mostly, the second one taught me that my tests had bugs too:

- **A name that was too long.** I gave the test instances very long names.
  With the domain added by the cloud, the hostname went over 64 characters
  and cloud-init reported an error. The image had nothing to do with it.
- **A slow DHCP.** I measured more than two minutes of waiting in one region.
  My test gave up too early.
- **A broken build tool.** A new version of my build container cut the network
  during customisation. I had to go back to the previous one while I fixed it.

One limit remains: this test runs right after publication, not before. If it
fails, the release is marked as failed, but the image is already online.

## What it costs

- **Follow-up, all the time.** A bot checks every day whether a distribution
  has shipped a version, and opens a pull request. Someone still has to review
  and merge it, for more than thirty images.
- **More bugs.** Every change can break something the distribution never
  tested. The tests reduce the risk, they do not remove it.
- **Exceptions.** On NixOS, cloud-init cannot configure the network, so NixOS
  does it. FreeBSD has its own tooling. Each case has to be documented,
  otherwise the promise of uniformity becomes false.
- **Infrastructure to run.** Storage, a router in front of it, a test cloud.
  If one of the three goes down, publishing stops.

## When I advise against it

Keep the official image if:

- you run a few instances, not a fleet;
- it boots fine on your platform, and nobody will ask you where it came from;
- you do not have the time to follow new versions.

A home-made image that nobody updates is worse than an official one.

## What I take away

- A checksum proves the file is the right one. It does not prove where it
  comes from.
- The hard part is not building an image. It is doing it again, properly, at
  every release.
- Test on a real cloud, and be suspicious of your own tests too.

The catalog is on [openimages.cloud](https://openimages.cloud), and the build
recipes are on [github.com/open-img-cloud](https://github.com/open-img-cloud).
If an image does not boot for you, open an issue: that is what helps me most.
