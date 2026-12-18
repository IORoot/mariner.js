# Read-only diagrams

Pan, zoom, spin, hover and double-click to collapse. Nothing can be edited.

```inframap
cloud internet "Internet"
region eu "EU West" {
  server web "Web"
  database db "Postgres"
}
internet --> web : HTTPS
web ==> db
```

The header picks this one's theme:

```inframap
%%{ theme: gameboy }%%
client browser
server api
browser <--> api
```
