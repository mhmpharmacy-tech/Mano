import {
  Baby, BookOpen, Calculator, ClipboardList, Droplets, FileText, HelpCircle,
  NotebookPen, Pill, Scale, ScanLine, Shield, Stethoscope, Syringe, Thermometer, Utensils,
  type LucideIcon,
} from 'lucide-react';
import type { FeatureIconKey } from '../navigation/featureCatalog.ts';

export const FEATURE_ICONS = {
  Baby, BookOpen, Calculator, ClipboardList, Droplets, FileText, HelpCircle,
  NotebookPen, Pill, Scale, ScanLine, Shield, Stethoscope, Syringe, Thermometer, Utensils,
} satisfies Record<FeatureIconKey, LucideIcon>;
