import {
  Baby, BookOpen, Calculator, ClipboardList, Droplets, FileText, HelpCircle, Home,
  LayoutGrid as GridView, NotebookPen, Pill, Scale, ScanLine, Shield, Stethoscope, Syringe, Thermometer, Utensils,
  type LucideIcon,
} from 'lucide-react';
import type { FeatureIconKey } from '../navigation/featureCatalog.ts';

export const FEATURE_ICONS = {
  Baby, BookOpen, Calculator, ClipboardList, Droplets, FileText, HelpCircle, Home,
  GridView, NotebookPen, Pill, Scale, ScanLine, Shield, Stethoscope, Syringe, Thermometer, Utensils,
} satisfies Record<FeatureIconKey, LucideIcon>;
