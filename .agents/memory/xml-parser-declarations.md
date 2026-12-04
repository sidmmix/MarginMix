---
name: XML parser behavior
description: fast-xml-parser behavior for declarations and source-position metadata.
---

When parsing XML with `fast-xml-parser`, set `ignorePiTags: true` when validating document root keys. Otherwise, an XML declaration can appear in the parsed object as a `?xml` key alongside the actual root.

**Why:** A root-structure assertion intended to require one sitemap root also rejected the valid XML declaration until this parser behavior was accounted for.

**How to apply:** For any XML document parsed into an object and checked for exact root keys, ignore processing-instruction tags or explicitly filter the declaration before checking the document structure.

When using `preserveOrder` with `captureMetaData`, treat an element's `endIndex` as an inclusive boundary when locating its closing tag. Searching for `</` through `endIndex` can select the parent element's closing tag instead.

**Why:** A scan that included the current closing tag's final character could run into the parent close and stop advancing while processing compact XML.

**How to apply:** Bound searches for an element's closing delimiter before its metadata `endIndex`, then verify compact elements as well as formatted XML.
