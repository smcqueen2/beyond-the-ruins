// Keep bookmarks to the sections that moved off the About page.
if (["#credits", "#privacy"].includes(location.hash)) {
  location.replace("credits.html" + location.search + location.hash);
}
