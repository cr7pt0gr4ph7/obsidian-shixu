// A window that looks like Obsidian's to the shell
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk?version=4.0';
import System from 'system';

GLib.set_prgname('obsidian');
Gtk.init();
new Gtk.Window({title: System.programArgs[0], default_width: 600, default_height: 400}).present();
new GLib.MainLoop(null, false).run();
