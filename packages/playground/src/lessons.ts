/** Every lesson, one JSON file each, checked as they load. */
import { parseLesson } from "./learn/schema.ts";
import editViaText from "./lessons/edit-via-text.json";
import addObject from "./lessons/add-object.json";

export const lessons = [addObject, editViaText].map(parseLesson);
