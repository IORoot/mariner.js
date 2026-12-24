/**
 * Registers the entity types a Source can name. Nothing here draws, so it also
 * serves where there is no document: see `parsing.ts`.
 */
import { registerEntities } from "@mariner/core";
import { basicEntities } from "@mariner/entities-basic";
import { catalogue } from "@mariner/entities-catalogue";

// A Pack registered here also needs a line in `sections.ts`, or its types are listed under Standard.
// One in `catalogue` already says its section.
registerEntities(basicEntities);
for (const pack of Object.values(catalogue)) registerEntities(pack);
