import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Award, ShieldCheck, Loader2, FileDown, QrCode } from "lucide-react";
import { toast } from "sonner";
import { formatDate } from "@/lib/format";
import { translate, useI18n } from "@/lib/i18n";
import {
  listCertificats,
  genererCertificat,
  verifierCertificat,
  getCertificatQrUrl,
  CertificatsApiError,
  type Certificat,
  type VerificationResult,
} from "@/api/certificats";
import { listMyEnrollments, type MyEnrollment } from "@/api/enrollments";

export const Route = createFileRoute("/app/certificats")({
  head: () => ({ meta: [{ title: `${translate("Certificats")} — Teach` }] }),
  component: Certificats,
});

function Certificats() {
  const { t } = useI18n();
  const [certificats, setCertificats] = useState<Certificat[] | null>(null);
  const [enrollments, setEnrollments] = useState<MyEnrollment[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);

  const load = async () => {
    setError(null);
    try {
      const [certs, enrolls] = await Promise.all([
        listCertificats(),
        listMyEnrollments({ page: 1, limit: 50 }),
      ]);
      setCertificats(certs);
      setEnrollments(enrolls.enrollments);
    } catch (err: any) {
      setError(
        err instanceof CertificatsApiError
          ? err.message
          : t("Impossible de charger les certificats."),
      );
      setCertificats([]);
      setEnrollments([]);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const codesCertificats = new Set(certificats?.map((c) => c.formationId) ?? []);
  const terminees = (enrollments ?? []).filter(
    (e) => e.progressPercent >= 100 && !codesCertificats.has(e.formationId),
  );

  async function handleGenerer(enrollmentId: string) {
    setGeneratingId(enrollmentId);
    try {
      await genererCertificat(enrollmentId);
      toast.success(t("Certificat généré avec succès !"));
      load();
    } catch (err: any) {
      toast.error(
        err instanceof CertificatsApiError
          ? err.message
          : t("Erreur lors de la génération du certificat."),
      );
    } finally {
      setGeneratingId(null);
    }
  }

  return (
    <>
      <PageHeader
        titre={t("Mes certificats")}
        description={t("Tes attestations de réussite et leur vérification.")}
      />

      {certificats === null ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> {t("Chargement de tes certificats…")}
        </div>
      ) : error ? (
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-destructive">{error}</p>
            <Button size="sm" variant="outline" className="mt-3" onClick={() => load()}>
              {t("Réessayer")}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {terminees.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  {t("Formations terminées — génère ton certificat")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {terminees.map((e) => (
                  <div
                    key={e.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"
                  >
                    <div className="min-w-0">
                      <div className="font-medium">{t(e.formationTitre)}</div>
                      <div className="text-sm text-muted-foreground">
                        {t("Progression 100% — certificat disponible")}
                      </div>
                    </div>
                    <Button size="sm" onClick={() => handleGenerer(e.id)} disabled={generatingId === e.id}>
                      {generatingId === e.id ? (
                        <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Award className="mr-1 h-3.5 w-3.5" />
                      )}
                      {t("Générer le certificat")}
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {certificats.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-2 p-8 text-center text-sm text-muted-foreground">
                <Award className="h-8 w-8" />
                {t("Aucun certificat pour le moment. Termine une formation pour en obtenir un.")}
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {certificats.map((c) => (
                <Card key={c.id} className="flex flex-col">
                  <CardContent className="flex flex-1 flex-col items-center gap-2 p-5 text-center">
                    <div className="grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary">
                      <Award className="h-6 w-6" />
                    </div>
                    <div className="mt-1 font-semibold">{c.formationTitre ?? t("Formation")}</div>
                    {c.nomComplet ? (
                      <div className="text-sm text-muted-foreground">{c.nomComplet}</div>
                    ) : null}
                    <div className="text-xs text-muted-foreground">
                      {t("Émis le")} {formatDate(c.dateEmission)}
                    </div>
                    <Badge variant="secondary" className="mt-1 font-mono">
                      {c.code}
                    </Badge>

                    {qrCode === c.code ? (
                      <div className="mt-2 flex flex-col items-center gap-2">
                        <img
                          src={getCertificatQrUrl(c.code)}
                          alt={`${t("QR code du certificat")} ${c.code}`}
                          className="h-36 w-36 rounded-lg border bg-white p-2"
                        />
                        <div className="flex items-center gap-2">
                          <a
                            href={getCertificatQrUrl(c.code)}
                            download={`certificat-${c.code}.png`}
                          >
                            <Button size="sm" variant="outline">
                              <FileDown className="mr-1 h-3.5 w-3.5" /> {t("Télécharger")}
                            </Button>
                          </a>
                          <Button size="sm" variant="ghost" onClick={() => setQrCode(null)}>
                            {t("Fermer")}
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {t("Scanne ce QR pour vérifier l'authenticité du certificat.")}
                        </p>
                      </div>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-2"
                        onClick={() => setQrCode(c.code)}
                      >
                        <QrCode className="mr-1 h-3.5 w-3.5" /> {t("Afficher le QR code")}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          <VerifSection />
        </div>
      )}
    </>
  );
}

function VerifSection() {
  const { t } = useI18n();
  const [code, setCode] = useState("");
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [checking, setChecking] = useState(false);

  async function handleVerifier() {
    if (!code.trim()) return;
    setChecking(true);
    try {
      const r = await verifierCertificat(code.trim());
      setResult(r);
    } catch (err: any) {
      toast.error(
        err instanceof CertificatsApiError
          ? err.message
          : t("Erreur lors de la vérification du certificat."),
      );
      setResult(null);
    } finally {
      setChecking(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <ShieldCheck className="h-4 w-4" /> {t("Vérifier un certificat")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            placeholder={t("Ex : TEACH-XXXX-XXXX-XXXX")}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleVerifier();
            }}
            className="max-w-xs font-mono"
          />
          <Button size="sm" onClick={handleVerifier} disabled={checking || !code.trim()}>
            {checking ? (
              <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
            ) : (
              <ShieldCheck className="mr-1 h-3.5 w-3.5" />
            )}
            {t("Vérifier")}
          </Button>
        </div>
        {result ? (
          result.valide && result.data ? (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
              <FileDown className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <div className="font-medium">{t("Certificat valide")}</div>
                <div>
                  {result.data.nomComplet ?? t("Le titulaire")} — {result.data.formationTitre ?? t("une formation")} — {t("émis le")}{" "}
                  {formatDate(result.data.dateEmission)}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              {result.message ?? t("Certificat invalide.")}
            </div>
          )
        ) : null}
      </CardContent>
    </Card>
  );
}
