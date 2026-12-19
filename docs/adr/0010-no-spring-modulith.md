# ADR-0010: Do not adopt Spring Modulith

- Status: accepted

## Context
ADR-0001 left "ArchUnit/Spring Modulith" as a possible next step to protect module boundaries. Since then
`ArchitectureTest` (ArchUnit) has been added and runs in CI on every push. It enforces the layering
described in `docs/architecture.md` (for example controllers go through services, not repositories).

Spring Modulith would add module verification, event publication registry, and generated module docs.

## Decision
Do not add Spring Modulith. Keep ArchUnit as the single boundary-enforcement tool, and extend
`ArchitectureTest` with more rules if cross-module coupling becomes a problem.

## Consequences
- This is one deployable for one team (a portfolio project). Modules never get split into services, and
  events are already handled by the existing realtime and notification code (ADR-0003).
- No new dependency, no extra Spring Boot version coupling, no restructuring of packages to fit Modulith's
  "top-level package = module" convention.
- We give up automatic module diagrams and the event publication registry. The diagrams in
  `docs/architecture.md` are maintained by hand.
- Revisit if the project gains multiple developers, or if modules start being extracted into separate services.
