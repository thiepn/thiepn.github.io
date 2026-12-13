import {
  BookMarked,
  BookOpen,
  Compass,
  Files,
  FileText,
  Gamepad2,
  Grid3x3,
  Languages,
  PenTool,
  Scissors,
  Swords,
  Timer,
  Type,
  Wrench,
} from 'lucide-react';

interface AppIconProps {
  name: string;
  className?: string;
}

export function AppIcon({ name, className = 'w-4 h-4' }: AppIconProps) {
  switch (name) {
    case 'FileText':
      return <FileText className={className} aria-hidden="true" />;
    case 'PenTool':
      return <PenTool className={className} aria-hidden="true" />;
    case 'Wrench':
      return <Wrench className={className} aria-hidden="true" />;
    case 'BookOpen':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'BookMarked':
      return <BookMarked className={className} aria-hidden="true" />;
    case 'Files':
      return <Files className={className} aria-hidden="true" />;
    case 'Type':
      return <Type className={className} aria-hidden="true" />;
    case 'Compass':
      return <Compass className={className} aria-hidden="true" />;
    case 'Swords':
      return <Swords className={className} aria-hidden="true" />;
    case 'Timer':
      return <Timer className={className} aria-hidden="true" />;
    case 'Grid3x3':
      return <Grid3x3 className={className} aria-hidden="true" />;
    case 'Languages':
      return <Languages className={className} aria-hidden="true" />;
    case 'Gamepad2':
      return <Gamepad2 className={className} aria-hidden="true" />;
    case 'Scissors':
      return <Scissors className={className} aria-hidden="true" />;
    default:
      return <FileText className={className} aria-hidden="true" />;
  }
}
