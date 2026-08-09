import { useI18n } from "@/lib/i18n";

interface PageHeaderProps {
  titre: string;
  description?: string;
  action?: React.ReactNode;
}

export function PageHeader({ titre, description, action }: PageHeaderProps) {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4 sm:flex sm:flex-wrap sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className="truncate text-2xl font-semibold tracking-tight text-foreground">{t(titre)}</h1>
        <div className="mt-1.5 h-1 w-12 rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-500 hover:w-20" />
        {description ? <p className="mt-2 text-sm text-muted-foreground">{t(description)}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
