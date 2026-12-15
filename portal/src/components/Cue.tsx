import {
  Bookmark, BookOpen, Calendar, CheckSquare, Clock, Compass, FileText, Flame,
  Globe, Grid2x2, Layers, Link, Monitor, Moon, Pin, Search, Settings, Star,
  Sun, Timer, User, Wrench, type LucideIcon,
} from 'lucide-react';

// The same destination keeps its shape and accent across navigation and results.
const symbols: Record<string, [LucideIcon, string?]> = {
  portal:[Compass], gateway:[Compass], boards:[Bookmark,'violet'], desk:[Layers,'teal'],
  suite:[Grid2x2,'amber'], apps:[Grid2x2,'amber'], app:[Grid2x2,'amber'],
  app_deeplink:[Link], favorites:[Star,'amber'], collections:[Layers,'violet'],
  workspace:[Layers,'teal'], workspaces:[Layers,'teal'], site:[Globe], shortcut:[Link],
  document:[FileText,'violet'], documents:[FileText,'violet'], command:[Wrench,'teal'],
  page:[Compass], inbox:[Bookmark], task:[CheckSquare,'teal'], tasks:[CheckSquare,'teal'],
  plan:[CheckSquare,'teal'], planner:[CheckSquare,'teal'], focus_review:[Timer,'amber'], docs_spaces:[Layers,'violet'],
  trackers:[Flame,'amber'], flows:[Link,'teal'], review:[Clock,'violet'],
  today:[Calendar], calendar:[Calendar], resume:[Clock,'violet'], focus:[Timer,'amber'],
  general:[Globe], student:[BookOpen,'violet'], developer:[Wrench,'teal'],
  all:[Grid2x2], pinned:[Pin,'amber'], read_later:[Bookmark,'violet'],
  account:[User], connections:[Link,'teal'], settings:[Settings], about:[Compass,'violet'],
  light:[Sun,'amber'], dark:[Moon,'violet'], system:[Monitor], weather:[Sun,'amber'],
  websites:[Globe], utilities:[Wrench,'teal'], feeds:[BookOpen,'violet'],
  saved:[Bookmark,'violet'], top:[Flame,'amber'], brief:[FileText], tech:[Monitor],
  wikipedia:[BookOpen], rss:[Link,'teal'], science:[Search,'teal'],
};

export function Cue({name, tile=false}: {name:string; tile?:boolean}) {
  const [Icon, tone='blue'] = symbols[name] ?? [Compass];
  return <span aria-hidden="true" className={tile ? 'cue cue-tile' : 'cue'} data-tone={tone}>
    <Icon size={16} strokeWidth={1.9} />
  </span>;
}
