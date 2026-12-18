---
editable: true
---

# An editable diagram

Drag nodes, add, link and delete them, change their properties and save the view.
Edits change the diagram's own text in this page only; pass `onChange` to `run()` to save it.

```inframap
server web "Web"
database db "Postgres"
web --> db
```
