/** Every lesson, one JSON file each, checked as they load. */
import { parseLesson } from "./learn/schema.ts";
import addObject from "./lessons/add-object.json";

export const lessons = [addObject].map(parseLesson);
