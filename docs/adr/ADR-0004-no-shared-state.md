# ADR-0004: No shared state store between host and remotes

**Date:** 2026-12-17
**Status:** Accepted

**Related:** [DESIGN.md §5](../DESIGN.md)

## Context

Multiple apps composed at runtime need to exchange data. A naive approach is a
shared global store (Redux/Zustand) exposed through `shared` — but that
reintroduces the tight coupling micro-frontends are meant to remove.

## Decision

**Do not** introduce a shared store. Keep state **isolated per app**, and
communicate across boundaries only via:

1. **Props** into the exposed component,
2. **Browser `CustomEvent`s** for notifications,
3. **URL / query params** for shareable state.

## Consequences

### Positive
- Remotes stay independently deployable and independently testable.
- No hidden coupling — each app's contract is its props/events, not a shared object.

### Negative / Trade-offs
- Cross-app workflows require explicit plumbing (events/URLs) instead of a store.
- No out-of-the-box "react to a state change in another app."

### Mitigations
- Document the props/event/URL contract per remote in its README.
- If shared state ever becomes truly necessary, add it deliberately as a new ADR.
