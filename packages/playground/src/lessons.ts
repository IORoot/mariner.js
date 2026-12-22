/** Every lesson, one JSON file each, checked as they load. */
import { parseLesson } from "./learn/schema.ts";
import addObject from "./lessons/add-object.json";
import connectObjects from "./lessons/connect-objects.json";
import editViaText from "./lessons/edit-via-text.json";
import saveAndShare from "./lessons/save-and-share.json";
import styleAConnection from "./lessons/style-a-connection.json";

export const lessons = [addObject, saveAndShare, editViaText, connectObjects, styleAConnection].map(parseLesson);
