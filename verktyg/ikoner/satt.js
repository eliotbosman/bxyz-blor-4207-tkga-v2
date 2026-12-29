ObjC.import('AppKit');

function run(argv) {
  const bild = $.NSImage.alloc.initWithContentsOfFile(argv[0]);
  return $.NSWorkspace.sharedWorkspace.setIconForFileOptions(bild, argv[1], 0);
}
