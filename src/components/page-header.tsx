import { useI18n } from "@/lib/i18n";

interface PageHeaderProps {
  titre: string;
  description?: string;
  eyebrow?: string;
  action?: React.ReactNode;
}

export function PageHeader({ titre, description, eyebrow, action }: PageHeaderProps) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow ? (
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
            {t(eyebrow)}
          </div>
        ) : null}
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-[1.9rem]">
          {t(titre)}
        </h1>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{t(description)}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
