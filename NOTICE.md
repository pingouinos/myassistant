# Ownership and License

Copyright © 2026 Airbus SAS. All rights reserved.

Source code transferred on 2026-11-18 by Sébastien Couet, Airbus employee ID SCOU0E9M (the Author) to Airbus SAS (the Assignee), under [REFERENCE OF THE SIGNED TRANSFER AGREEMENT]. The Assignee is now responsible for its maintenance and evolution.

License: proprietary, Airbus internal use, with the reuse right retained by the Author below.

## Reuse right retained by the Author

Under the agreement referenced above, the Assignee grants the Author a non-exclusive, royalty-free, perpetual, worldwide and irrevocable license to use, copy, modify and distribute the source code as transferred on the date above, and derivative works of it, including in a professional capacity for another employer or client.

This license does not cover:
- changes made to the code by the Assignee after the transfer date;
- the Assignee's data, configurations and documents;
- the Assignee's trademarks and names.

If this file and the signed transfer agreement differ, the agreement prevails.

## Third-party components

No third-party library is bundled in `projects.gs`. Two libraries are loaded by the browser from a public CDN (jsDelivr, with unpkg as fallback):

| Library | Usage | License | To check |
|---|---|---|---|
| `dhtmlx-gantt` v10, Standard edition | Gantt view (`ui/index.html`) | **GPL v2** (a commercial license is available from the vendor) | GPL compatibility with internal use, and whether loading from a public CDN is allowed |
| `vis-network` | Graph view (`ui/network.js`) | Apache-2.0 or MIT, at your choice | Whether loading from a public CDN is allowed |

Development dependencies (esbuild, TypeScript, Vitest, ExcelJS, clasp…) are used to build and test, and are not shipped in the application.
