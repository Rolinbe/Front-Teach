// src/components/document-preview.tsx

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FileAudio, FileText, FileVideo, ExternalLink, Image as ImageIcon } from "lucide-react";
import { PdfPreview } from "@/components/pdf-preview";
import { useI18n } from "@/lib/i18n";

export interface PreviewableDocument {
  id?: string;
  titre: string;
  description?: string | null;
  type: string;
  urlFichier: string;
  mimeType?: string | null;
}

const TYPE_LABEL: Record<string, string> = {
  VIDEO: "Vidéo",
  PDF: "PDF",
  AUDIO: "Audio",
  SLIDES: "Slides",
  TEXTE: "Texte",
  IMAGE: "Image",
  EXERCICE_PRATIQUE: "Exercice",
};

export function DocumentPreviewDialog({
  open,
  onOpenChange,
  document: doc,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  document: PreviewableDocument;
}) {
  const isVideo = doc.type === "VIDEO";
  const isAudio = doc.type === "AUDIO";
  const isPdf = doc.type === "PDF" || doc.mimeType === "application/pdf";
  const isImage = doc.type === "IMAGE";
  const previewable = isVideo || isAudio || isPdf || isImage;
  const { t } = useI18n();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t(doc.titre)}</DialogTitle>
          {doc.description && <DialogDescription>{t(doc.description)}</DialogDescription>}
        </DialogHeader>

        <div className="max-h-[70vh] overflow-auto">
          {isVideo && (
            <video src={doc.urlFichier} controls autoPlay className="w-full rounded-md bg-black" />
          )}
          {isAudio && <audio src={doc.urlFichier} controls className="w-full" />}
          {isPdf && <PdfPreview supportId={doc.id} url={doc.urlFichier} titre={t(doc.titre)} />}
          {isImage && (
            <img src={doc.urlFichier} alt={t(doc.titre)} className="w-full rounded-md border" />
          )}
          {!previewable && (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <FileText className="h-10 w-10 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">
                {t("Ce type de document")} ({t(TYPE_LABEL[doc.type] ?? doc.type)}){" "}
                {t("ne peut pas être affiché dans le navigateur.")}
              </p>
              <a href={doc.urlFichier} target="_blank" rel="noreferrer">
                <Button size="sm" variant="outline" className="gap-1.5">
                  <ExternalLink className="h-4 w-4" /> {t("Ouvrir / Télécharger")}
                </Button>
              </a>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function typeIcon(type: string, className = "h-4 w-4") {
  switch (type) {
    case "VIDEO":
      return <FileVideo className={className} />;
    case "AUDIO":
      return <FileAudio className={className} />;
    case "IMAGE":
      return <ImageIcon className={className} />;
    case "SLIDES":
      return <FileText className={className} />;
    default:
      return <FileText className={className} />;
  }
}

export function typeLabel(type: string): string {
  return TYPE_LABEL[type] ?? type;
}
