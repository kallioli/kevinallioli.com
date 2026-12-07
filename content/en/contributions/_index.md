---
title: "Contributions"
translationKey: "contributions"
description: "The register of my upstream OpenStack changes, with their Gerrit number, their state, and a link to each review."
note: "This register is regenerated from the OpenDev Gerrit API by a script in the repository. It lists everything: merged changes, changes in review, and abandoned ones. An abandoned patch usually means the problem was framed wrong, or that a better fix already existed. That is information, not a stain."
heading: "OpenStack contributions register"
highlightsTitle: "Highlights"
highlights:
  - key: "security"
    changes: [1002877, 1002891, 1005130]
  - key: "modernisation"
    changes: [1002869, 1002871, 1012534]
  - key: "openstacksdk"
    changes: [984963]
---

I contribute to OpenStack under the Gerrit account `kallioli`. This is
recent: most of what follows dates from August 2026. "Upstream contributor
to Horizon and openstacksdk" is accurate; nothing stronger would be, and
all of it is one click away from being checked.

Most of the work is on Horizon, the OpenStack dashboard: codebase
modernisation (Python 3.14, Django 6.0) and a series of security fixes,
mostly about escaping content and about how much the WebSSO flow trusts the
Referer header.

Where each one stands is in the table below rather than in this sentence. It
moves at the pace of review, and prose that copies it is prose that ends up
lying.
