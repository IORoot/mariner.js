/** Every lesson, one JSON file each, checked as they load. */
import { parseLesson } from "./learn/schema.ts";
import addObject from "./lessons/add-object.json";
import saveAndShare from "./lessons/save-and-share.json";

export const lessons = [addObject, saveAndShare].map(parseLesson);
