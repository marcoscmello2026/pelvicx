/**
 * PelvicX · Páginas legais
 */
import { applyPreferences, hydrateIcons, initGlobalUI } from "./ui.js";
import { getPreferences } from "./storage.js";

hydrateIcons();
initGlobalUI();
applyPreferences(getPreferences());
