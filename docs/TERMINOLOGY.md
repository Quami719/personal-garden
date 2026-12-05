# Lumari terminology

Established by the user on 2026-12-04. This explicitly names the application and supersedes the earlier instruction to retain Personal Garden as its formal name. Ascendant Arc remains the approved symbol; Chart remains the capture identity.

| Term | Meaning |
| --- | --- |
| Lumari | The application |
| Atlas | Your navigable 3D knowledge graph |
| Garden | Your weighted 2D collection |
| Spark | An individual saved item |
| Thread | A relationship between two Sparks |
| Constellation | An emerging cluster of related Sparks |
| Chart | The act of collecting something |
| Context | Personal thoughts attached to a Spark |
| Rediscovery | A meaningful new relationship involving older content |

Atlas and Garden share the same Sparks and Threads. They are two views of one collection. Weighting is automatic; no layout-mode control is exposed.

The user's subsequent parity requirement applies these terms to the data model, functions, files, protocols, storage namespaces, tests and interface. Canonical data is Collection schema 3: `sparks`, `manualThreads`, `dismissedThreads` and Spark `chartId`. The view components are `Atlas.jsx` and `Garden.jsx`; relationships are built as Threads and groups as Constellations. New backups and storage use Lumari names. No old domain aliases are exported.

Versioned adapters under `src/legacy/` read historical documents, receipts, databases, queued Charts and verified public model components. Imports convert once and export only schema 3. Privacy metadata is version 1; historical Collection schemas 1 and 2 migrate through explicit adapters. Original saved Spark identities and coordinates remain unchanged so Thread references and replay protection remain valid. Historical evidence, supplied artwork and saved content retain their original bytes. Deployment addresses are external configuration, not domain/storage identifiers.

Context and Rediscovery name requested work still in progress. Establishing the vocabulary does not claim that either feature is already complete.
