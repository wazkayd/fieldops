# FieldOps: Image Assets & Media Sourcing

**Version:** 1.0, 2 January 2027. Supports the [design specification](FIELDOPS_DESIGN_SPEC.md), section 9.

## Product decision

FieldOps is an operational product, not a retail catalogue. It should use restrained marketing imagery and authentic, user-captured job evidence. Do not fill operational screens with decorative stock photography.

## Approved asset strategy

| Asset type | Source / method | Production treatment |
|---|---|---|
| Landing/marketing hero | Pexels first; Unsplash as secondary | Download licensed file, optimise locally, record source and creator |
| People | Initials | Do not use random stock portraits as if they depict actual staff |
| Job evidence | Captured by the technician in the Expo app | Upload to private object storage using short-lived signed URLs; enforce access control |
| Demo evidence | Generated synthetic examples or clearly labelled licensed stock | Label as demo imagery; never imply it documents a real completed job |
| Map/location | Fictional places on an illustrative map | Label as demo. A real map provider is not in the first release |
| Brand/UI icons | Lucide or a consistent open-source icon set | Keep icon stroke, size and semantics consistent |

## Source websites

- Pexels: https://www.pexels.com/license/
- Unsplash: https://unsplash.com/license
- Lucide: https://lucide.dev/license

Check the current licence terms and each asset's restrictions when acquiring files. Avoid visible third-party logos, identifiable private sites, sensitive location details and imagery that implies endorsement.

## Where files go

None of these files exists yet. Photos taken in the phone app go to private storage, never into the repository.

```text
apps/web/public/images/
├── marketing/
│   ├── technician-at-work.webp
│   └── service-equipment.webp
└── demo-evidence/
    ├── hvac-inspection-before.webp
    └── hvac-inspection-after.webp
```

## Asset manifest

Record one row per image when it is added. The rows below are planned.

| Asset ID | Local path | Original source page | Creator | Licence checked on | Usage | Notes |
|---|---|---|---|---|---|---|
| FO-MKT-001 | `apps/web/public/images/marketing/technician-at-work.webp` | Pending selection | Pending | Pending | Marketing hero | Must have no visible third-party logo |
| FO-DEMO-001 | `apps/web/public/images/demo-evidence/hvac-inspection-before.webp` | Generated synthetic asset | N/A | N/A | Demo jobs | Clearly fictional demo evidence |

Do not commit private customer evidence, real site photographs or personal information into the public repository. Production media belongs in private object storage with authenticated access, retention rules and auditability.
