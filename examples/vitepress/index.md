# Read-only diagrams

Pan, zoom, spin, hover and double-click to collapse. Nothing can be edited.

```mariner
cloud internet "Internet"
region eu "EU West" {
  server web "Web"
  database db "Postgres"
}
internet --> web : HTTPS
web ==> db
```

Connections end in any shape, and a relationship operator draws Mermaid's entity relationship markers:

```mariner
database customer
database order
customer ||--o{ order : places
```

The header picks this one's renderer:

```mariner
%%{ renderer: minimal }%%
client browser
server api
browser <--> api
```
