// The release changes the number in this file, and the build puts it in the bundle.
import project from "../../../../package.json" with { type: "json" };

export const APP_VERSION = project.version;
