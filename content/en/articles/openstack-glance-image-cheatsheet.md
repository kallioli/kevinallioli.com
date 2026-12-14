---
title: "Configuring cloud images with Glance"
date: 2025-08-20
draft: false
description: "A cheat sheet of Glance image properties: OS identification, VirtIO disk and network, UEFI and Secure Boot, vTPM, with ready-to-use commands for Linux and Windows."
pillar: "System images"
tags: ["openstack", "glance", "nova", "system images", "virtio", "windows"]
---

A cloud image is more than a disk. Glance stores **properties** with it,
and Nova reads them every time an instance boots to build the virtual
machine: disk controller, network card, firmware, guest agent. A missing
property means a black screen, no network card, or a Windows guest that
refuses to boot.

This cheat sheet covers the properties that matter with the KVM hypervisor
(Nova's libvirt driver), the usual traps, and commands to copy. It does not
replace [the official documentation](https://docs.openstack.org/glance/latest/admin/useful-image-properties.html).

## The two commands to keep

### Linux (Ubuntu 24.04, UEFI, VirtIO)

```bash
openstack image create "ubuntu-24.04" \
  --file ubuntu-24.04.qcow2 \
  --disk-format qcow2 \
  --container-format bare \
  --property os_type=linux \
  --property os_distro=ubuntu \
  --property os_version=24.04 \
  --property architecture=x86_64 \
  --property hw_firmware_type=uefi \
  --property hw_machine_type=q35 \
  --property hw_disk_bus=scsi \
  --property hw_scsi_model=virtio-scsi \
  --property hw_vif_model=virtio \
  --property hw_vif_multiqueue_enabled=true \
  --property hw_qemu_guest_agent=yes
```

### Windows Server 2025 (VirtIO drivers already in the image)

```bash
openstack image create "windows-server-2025" \
  --file windows-server-2025.qcow2 \
  --disk-format qcow2 \
  --container-format bare \
  --property os_type=windows \
  --property os_distro=windows \
  --property os_version=2025 \
  --property architecture=x86_64 \
  --property hw_firmware_type=uefi \
  --property hw_machine_type=q35 \
  --property os_secure_boot=required \
  --property hw_disk_bus=scsi \
  --property hw_scsi_model=virtio-scsi \
  --property hw_vif_model=virtio \
  --property hw_qemu_guest_agent=yes \
  --property hw_pointer_model=usbtablet
```

> **Ceph storage.** With a Ceph (RBD) backend, upload the image as `raw`
> rather than `qcow2`. Nova and Cinder can then clone it instead of copying
> it, and instances boot in seconds.

## Identifying the system

| Property        | Values              | Effect                                          |
| --------------- | ------------------- | ----------------------------------------------- |
| `os_type`       | `linux`, `windows`  | Changes the machine Nova builds (see below)     |
| `os_distro`     | `ubuntu`, `windows` | Normalised distribution name                    |
| `os_version`    | `24.04`, `2025`     | Version, free string                            |
| `architecture`  | `x86_64`, `aarch64` | CPU architecture, used by the scheduler         |
| `os_admin_user` | `Administrator`     | Account whose password `nova set-password` changes |

`os_type=windows` is not cosmetic. The libvirt driver then turns on Hyper-V
enlightenments (better performance under KVM), creates a FAT32 swap
partition, and keeps the injected hostname under 16 characters, the NetBIOS
limit.

For `os_distro`, Glance recognises a closed list of lowercase values, taken
from the libosinfo project's vocabulary: `almalinux`, `centos`, `debian`,
`fedora`, `freebsd`, `opensuse`, `rhel`, `rocky`, `ubuntu`, `windows`,
among others. Sticking to it avoids `Ubuntu`, `ubuntu` and `Ubuntu Server`
side by side in one catalogue, and makes filters reliable:

```bash
openstack image list --property os_distro=rocky --property os_version=9
```

## Disk and network

| Property                    | Values                          | Effect                                   |
| --------------------------- | ------------------------------- | ---------------------------------------- |
| `hw_disk_bus`               | `virtio`, `scsi`, `sata`, `ide` | Bus of the root disk                     |
| `hw_scsi_model`             | `virtio-scsi`                   | Controller used when the bus is `scsi`   |
| `hw_cdrom_bus`              | same values                     | Bus of the CD drive (config drive, ISO)  |
| `hw_vif_model`              | `virtio`, `e1000`, `e1000e`     | Network card model                       |
| `hw_vif_multiqueue_enabled` | `true`                          | One network queue per vCPU               |

Two combinations make sense for the disk:

- **`hw_disk_bus=virtio`** alone: virtio-blk, the simplest, one PCI device
  per disk.
- **`hw_disk_bus=scsi` with `hw_scsi_model=virtio-scsi`**: one controller
  for every disk, `discard` (TRIM) support to hand freed space back to the
  storage, and familiar `/dev/sdX` names. This is the default used above.

`hw_scsi_model` alone, with `hw_disk_bus=virtio`, does nothing: the SCSI
controller is never used.

## Firmware and security

| Property           | Values                             | Effect                        |
| ------------------ | ---------------------------------- | ----------------------------- |
| `hw_firmware_type` | `bios`, `uefi`                     | Virtual machine firmware      |
| `hw_machine_type`  | `q35`, `pc`                        | Emulated chipset              |
| `os_secure_boot`   | `required`, `optional`, `disabled` | UEFI Secure Boot              |
| `hw_tpm_version`   | `2.0`                              | Adds a virtual TPM            |
| `hw_tpm_model`     | `tpm-crb`, `tpm-tis`               | TPM interface                 |

On x86_64, Secure Boot needs `hw_firmware_type=uefi` **and** the Q35
chipset, either through `hw_machine_type=q35` on the image or through the
host's `libvirt.hw_machine_type` setting. With `optional`, Nova only turns
it on when every condition is met, silently otherwise. If the flavor also
carries `os:secure_boot` with a different value, instance creation fails.

The virtual TPM needs the operator to have enabled it in Nova
(`libvirt.swtpm_enabled` on every compute host). Windows 11 requires it and
BitLocker benefits from it; Windows Server does not need it to install.

## Operations

| Property              | Values                  | Effect                                                    |
| --------------------- | ----------------------- | --------------------------------------------------------- |
| `hw_qemu_guest_agent` | `yes`                   | Channel for the guest agent: clean shutdown, disk freeze  |
| `os_require_quiesce`  | `yes`                   | Refuses a snapshot if the agent cannot freeze the disks   |
| `hw_pointer_model`    | `usbtablet`             | Aligned cursor in the VNC or SPICE console                |
| `hw_video_model`      | `virtio`, `vga`, `none` | Emulated graphics card                                    |
| `img_config_drive`    | `optional`, `mandatory` | Forces a config drive on the instance                     |

`hw_qemu_guest_agent=yes` only adds the channel: the agent still has to be
installed in the image (`qemu-guest-agent` on Linux, the MSI shipped with
the virtio-win drivers on Windows).

## What not to set by hand

OpenStack sets some properties itself. They show up in
`openstack image show`, but copying them into a new image makes no sense:

- `instance_uuid`, `image_type=snapshot`, `base_image_ref`: set on instance
  snapshots;
- `cinder_encryption_key_id` and `cinder_encryption_key_deletion_policy`:
  set when an image is created from an encrypted volume;
- `hw_rng_model`: no effect since Ussuri, Nova adds a virtio-rng device on
  its own.

The other way round, a snapshot **inherits** the properties of its source
image. A mistake in the base image spreads to every image derived from it.

## Windows: two ways to VirtIO

Windows has no VirtIO driver at install time. Without a storage driver, it
stops at boot with `INACCESSIBLE_BOOT_DEVICE`.

**The right way** is to bake the virtio-win drivers, the guest agent and
Cloudbase-Init in when the image is built, then upload it straight away
with the VirtIO properties (command above). Tools such as
[windows-openstack-imaging-tools](https://github.com/cloudbase/windows-openstack-imaging-tools)
automate that build.

**To rescue an existing image** without drivers:

1. Upload it with `hw_disk_bus=sata` and `hw_vif_model=e1000e`. With
   `hw_machine_type=q35`, the `ide` bus does not exist: use `sata`.
2. Boot an instance, install the virtio-win drivers and the agent.
3. Attach any small volume to the instance: Windows then loads the VirtIO
   storage driver and keeps it active for the next boot.
4. Shut the instance down and snapshot it. Installing drivers inside an
   instance does not change the source image.
5. Switch the snapshot to VirtIO:

```bash
openstack image set <SNAPSHOT_ID> \
  --property hw_disk_bus=scsi \
  --property hw_scsi_model=virtio-scsi \
  --property hw_vif_model=virtio
```

## Linux versus Windows

| Property              | Linux                        | Windows Server                             |
| --------------------- | ---------------------------- | ------------------------------------------ |
| `os_type`             | `linux`                      | `windows`                                  |
| `os_distro`           | `ubuntu`, `debian`, `rocky`… | `windows`                                  |
| `os_version`          | `24.04`, `12`, `9`…          | `2019`, `2022`, `2025`                     |
| `hw_firmware_type`    | `uefi`                       | `uefi`                                     |
| `hw_machine_type`     | `q35`                        | `q35`                                      |
| `os_secure_boot`      | `optional`                   | `required`                                 |
| `hw_disk_bus`         | `scsi` (or `virtio`)         | `scsi` with baked drivers, else `sata`     |
| `hw_scsi_model`       | `virtio-scsi`                | `virtio-scsi` with baked drivers           |
| `hw_vif_model`        | `virtio`                     | `virtio` with baked drivers, else `e1000e` |
| `hw_qemu_guest_agent` | `yes`                        | `yes` (virtio-win agent)                   |
| `hw_pointer_model`    | not needed                   | `usbtablet`                                |
| Initialisation        | cloud-init                   | Cloudbase-Init                             |

Secure Boot on Linux depends on the distribution's signed boot loader
(shim): most major distributions ship one, but a hand-built image should be
checked before moving to `required`.

## Checking

On the Glance side, the properties actually set:

```bash
openstack image show <IMAGE_ID> -c properties -f yaml
```

Inside a Linux instance, what Nova actually built:

```bash
lsblk -o NAME,TRAN,MODEL      # disk: virtio-blk (vda) or SCSI (sda)
ethtool -i eth0 | head -1     # network driver: virtio_net
ls /sys/firmware/efi          # present when the firmware is UEFI
mokutil --sb-state            # Secure Boot state
```

## Further reading

- [Glance: *Useful image properties*](https://docs.openstack.org/glance/latest/admin/useful-image-properties.html)
- [Nova: UEFI and Secure Boot](https://docs.openstack.org/nova/latest/admin/secure-boot.html)
- [Nova: emulated TPM](https://docs.openstack.org/nova/latest/admin/emulated-tpm.html)
- [libosinfo](https://libosinfo.org) (vocabulary for system names)
- [Cloudbase-Init](https://cloudbase.it/cloudbase-init/) and [virtio-win drivers](https://fedorapeople.org/groups/virt/virtio-win/direct-downloads/latest-virtio/)
