# Mini Pokédex

A single-page Angular application for browsing Pokémon and building teams.

The application uses the public [PokéAPI GraphQL endpoint](https://beta.pokeapi.co/graphql/v1beta)
for Pokémon data and a local mock GraphQL server for team queries and mutations.

The project is built with Angular 21 using standalone components, Signals,
RxJS, Reactive Forms, and a custom `BehaviorSubject`-based state management
approach without NgRx, Akita, or NGXS.

---

## Stack

- Angular 21
- Angular CLI 21
- Angular CDK 21
- Standalone components
- Signals
- `OnPush` change detection
- RxJS 7
- Custom `BehaviorSubject` stores
- Reactive Forms
- GraphQL
- PokéAPI GraphQL
- `json-graphql-server`
- Jasmine / Karma
- Dependency-free SVG radar chart

---

## Requirements

Recommended environment:

- Node.js 24+
- npm 11+
- Angular 21

Check your installed versions:

```bash
node --version
npm --version
npx ng version
