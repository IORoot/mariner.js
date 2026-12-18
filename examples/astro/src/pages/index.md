---
layout: ../Layout.astro
---

# inframap in Astro

```inframap
cloud internet "Internet"
server web "Web"
database db "Postgres"
internet --> web : HTTPS
web ==> db
```
