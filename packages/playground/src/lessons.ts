/** Every lesson, one JSON file each, checked as they load. */
import { parseLesson } from "./learn/schema.ts";
import addObject from "./lessons/add-object.json";
import connectObjects from "./lessons/connect-objects.json";

export const lessons = [addObject, connectObjects].map(parseLesson);
