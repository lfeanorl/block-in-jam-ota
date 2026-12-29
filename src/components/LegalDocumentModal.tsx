import { useEffect, type CSSProperties } from 'react';
import type { ThemeDefinition } from '../core/ThemeConfig';
import { useI18n } from '../i18n';
import { soundEngine } from '../audio/SoundEngine';

export type LegalDocType = 'privacy' | 'terms';

interface LegalDocumentModalProps {
  docType: LegalDocType;
  theme: ThemeDefinition;
  onClose: () => void;
}

function SectionHeading({ children, theme }: { children: string; theme: ThemeDefinition }) {
  return (
    <h3
      style={{
        fontSize: 13.5,
        fontWeight: 900,
        color: theme.text.primary,
        margin: '16px 0 8px',
        paddingBottom: 4,
        borderBottom: `1px solid ${theme.surface.panelBorder}`,
      }}
    >
      {children}
    </h3>
  );
}

function BulletList({ items, color }: { items: Array<{ label: string; text: string }>; color: string }) {
  return (
    <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 7 }}>
      {items.map((item) => (
        <li key={item.label} style={{ fontSize: 12.5, lineHeight: 1.5, color }}>
          <strong>{item.label}: </strong>
          {item.text}
        </li>
      ))}
    </ul>
  );
}

const PRIVACY_TR_ITEMS = [
  { label: 'Toplanan Veriler', text: 'Anonim veya bağlı Firebase kullanıcı kimliği (UID), isteğe bağlı takma ad ve ülke kodu, oyun ilerlemesi/envanter (playerSaves), liderlik/haftalık lig puanları ve (Ayarlar\'da açıksa) performans/çökme raporları.' },
  { label: 'Firebase Hizmetleri', text: 'Kimlik doğrulama (anonim, Google, Apple), bulut kayıt ve liderlik (Cloud Firestore), kötüye kullanım koruması (App Check), kullanım analitiği (Analytics) ve hata raporlama (Crashlytics).' },
  { label: 'Reklam (AdMob)', text: 'İlk 10 kampanya bölümünde geçiş reklamı gösterilmez. İsteğe bağlı ödüllü reklamlar ve (Reklamsız paket alınmadıysa) sınırlı geçiş reklamları AdMob aracılığıyla sunulur.' },
  { label: 'Uygulama İçi Satın Alım (RevenueCat / Google Play / App Store)', text: 'Ödemeler doğrudan uygulama mağazaları tarafından işlenir; kart bilgileriniz sunucularımızda saklanmaz. RevenueCat yalnızca satın alma haklarını (ör. Reklamsız Paket) doğrular.' },
  { label: 'Analitik Tercihi', text: 'Ayarlar ekranındaki Analitik ve Hata Raporları anahtarıyla veri paylaşımını istediğiniz an kapatabilirsiniz.' },
  { label: 'Hesap ve Veri Silme', text: 'Ayarlar → Hesabımı Sil adımıyla (çift onay) cihazdaki ve buluttaki tüm verilerinizi ve Firebase hesabınızı kalıcı olarak silebilirsiniz.' },
];

const PRIVACY_EN_ITEMS = [
  { label: 'Data We Collect & Store', text: 'Anonymous or linked Firebase Auth UID, optional nickname/country code, game progress and inventory (playerSaves), leaderboard/weekly league scores, device/app diagnostics, and ad/purchase telemetry (when analytics is enabled in Settings).' },
  { label: 'Firebase Services (Google LLC)', text: 'We use Firebase Authentication (anonymous, Google Sign-In, Sign in with Apple), Cloud Firestore (cloud saves, leaderboards, weekly leagues), Firebase App Check (Play Integrity / App Attest / reCAPTCHA v3 anti-abuse), Firebase Analytics, and Firebase Crashlytics.' },
  { label: 'Advertising (AdMob)', text: 'Optional rewarded ads and limited interstitial ads (never during the first 10 campaign levels and disabled permanently with the No Ads pack) are served via Google AdMob.' },
  { label: 'In-App Purchases (RevenueCat / StoreKit / Play Billing)', text: 'Real-money transactions are processed solely by Apple App Store or Google Play. RevenueCat verifies entitlements (such as No Ads) without storing payment card details on our servers.' },
  { label: 'Your Choices & Opt-Out', text: 'You can disable Analytics & Crash Reports at any time under Settings.' },
  { label: 'Account & Data Deletion', text: 'You can permanently delete your account, local save, and cloud save anytime inside the app via Settings → Delete Account (two-step confirmation).' },
  { label: 'Children', text: 'The game is not directed to children under 13 and does not knowingly collect personal information from children.' },
];

const TERMS_TR_ITEMS = [
  { label: 'Lisans', text: 'Feanor Games size BLOCK IN JAM oyununu ticari olmayan kişisel eğlence amacıyla kullanmanız için devredilemez bir lisans verir.' },
  { label: 'Sanal Öğeler ve Satın Alımlar', text: 'Altın, elmas, güçlendirici ve kozmetiklerin nakit karşılığı yoktur. Gerçek para ile yapılan satın alımlar Google Play veya App Store üzerinden faturalandırılır ve ilgili mağazanın iade koşullarına tabidir. Reklamsız Paket gibi haklarınızı Satın Alımları Geri Yükle ile geri alabilirsiniz.' },
  { label: 'Adil Oyun ve Liderlik', text: 'Hile, skor manipülasyonu, saat değiştirme, bot kullanımı veya uygunsuz takma adlar yasaktır; tespit halinde skorlar sıfırlanabilir veya hesap kısıtlanabilir.' },
  { label: 'Hesap Silme', text: 'Hesabınızı istediğiniz zaman Ayarlar → Hesabımı Sil üzerinden kalıcı olarak silebilirsiniz. Silinen ilerleme ve sanal öğeler geri getirilemez.' },
  { label: 'Sorumluluk', text: 'Oyun yürürlükteki zorunlu tüketici hakları saklı kalmak kaydıyla "olduğu gibi" sunulur.' },
];

const TERMS_EN_ITEMS = [
  { label: 'License', text: 'Feanor Games grants you a personal, non-exclusive, non-transferable license to play BLOCK IN JAM for non-commercial entertainment.' },
  { label: 'Virtual Items & IAP', text: 'Coins, gems, boosters, themes, and cosmetics have no cash value and are non-transferable. Real-money purchases are billed by Apple App Store or Google Play and subject to their refund rules. Use Restore Purchases to recover non-consumable entitlements such as No Ads.' },
  { label: 'Fair Play & Leaderboards', text: 'Cheating, score manipulation, clock tampering, automated bots, or abusive nicknames are prohibited and may result in leaderboard removal or account restriction.' },
  { label: 'Account Deletion & Termination', text: 'You may permanently delete your account via Settings → Delete Account. Deleted accounts and virtual items cannot be recovered.' },
  { label: 'Service Changes & Liability', text: 'The game is provided "as is" without warranties beyond mandatory consumer protection laws.' },
];

export function LegalDocumentModal({ docType, theme, onClose }: LegalDocumentModalProps) {
  const { lang, t } = useI18n();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        soundEngine.playUiClick();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  const handleClose = () => {
    soundEngine.playUiClick();
    onClose();
  };

  const isPrivacy = docType === 'privacy';
  const title = isPrivacy ? t('settings.privacyPolicy') : t('settings.termsOfService');
  const preferTurkish = lang === 'tr';

  const summaryStyle: CSSProperties = {
    fontSize: 11.5,
    lineHeight: 1.45,
    color: theme.text.secondary,
    margin: '6px 0 0',
  };

  const trSection = (
    <section key="tr">
      <SectionHeading theme={theme}>Türkçe (Tam Metin)</SectionHeading>
      {isPrivacy && (
        <p style={{ fontSize: 12.5, lineHeight: 1.5, color: theme.text.primary, margin: '0 0 8px' }}>
          <strong>BLOCK IN JAM</strong>, Feanor Games tarafından isteğe bağlı ödüllü reklamlar ve uygulama içi satın alımlar içeren ücretsiz bir bulmaca oyunu olarak sunulmaktadır.
        </p>
      )}
      <BulletList items={isPrivacy ? PRIVACY_TR_ITEMS : TERMS_TR_ITEMS} color={theme.text.primary} />
    </section>
  );

  const enSection = (
    <section key="en">
      <SectionHeading theme={theme}>{isPrivacy ? 'English (Full Policy)' : 'English (Full Terms)'}</SectionHeading>
      {isPrivacy && (
        <p style={{ fontSize: 12.5, lineHeight: 1.5, color: theme.text.primary, margin: '0 0 8px' }}>
          Feanor Games built <strong>BLOCK IN JAM</strong> as a free-to-play puzzle game with optional rewarded ads and in-app purchases. This policy describes how we process information across mobile (Android/iOS) and web builds.
        </p>
      )}
      <BulletList items={isPrivacy ? PRIVACY_EN_ITEMS : TERMS_EN_ITEMS} color={theme.text.primary} />
    </section>
  );

  return (
    <div
      className="modal-backdrop"
      data-testid="legal-doc-modal"
      data-legal-doc={docType}
      onClick={handleClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: theme.surface.modalBackdrop,
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        zIndex: 130,
      }}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 400,
          maxHeight: '86dvh',
          borderRadius: 22,
          backgroundColor: theme.surface.modalCard,
          border: `1.5px solid ${theme.surface.modalBorder}`,
          boxShadow: `0 6px 0 ${theme.surface.modalLip}, 0 24px 50px rgba(35,38,43,0.34)`,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Fixed Header */}
        <div
          style={{
            flexShrink: 0,
            padding: '12px 14px',
            borderBottom: `1.5px solid ${theme.surface.panelBorder}`,
            backgroundColor: theme.surface.modalCard,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          <button
            type="button"
            className="tactile-btn"
            data-testid="legal-modal-back-btn"
            onClick={handleClose}
            style={{
              height: 36,
              paddingInline: 12,
              borderRadius: 11,
              backgroundColor: theme.surface.button,
              border: `1.5px solid ${theme.surface.panelBorder}`,
              boxShadow: `0 2px 0 ${theme.shell.cardLip}`,
              color: theme.text.primary,
              fontSize: 12.5,
              fontWeight: 900,
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            {t('common.back')}
          </button>

          <h2
            style={{
              fontSize: 14,
              fontWeight: 900,
              color: theme.text.primary,
              textAlign: 'center',
              flex: 1,
              minWidth: 0,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {title}
          </h2>

          <button
            type="button"
            className="tactile-btn"
            data-testid="legal-modal-close-btn"
            onClick={handleClose}
            aria-label={t('common.close')}
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              backgroundColor: theme.surface.button,
              border: `1px solid ${theme.surface.panelBorder}`,
              boxShadow: `0 2px 0 ${theme.shell.cardLip}`,
              color: theme.text.primary,
              fontSize: 18,
              fontWeight: 800,
              lineHeight: 1,
              flexShrink: 0,
            }}
          >
            ×
          </button>
        </div>

        {/* Scrollable Content */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            WebkitOverflowScrolling: 'touch',
            padding: '14px 16px 22px',
          }}
        >
          <p style={{ margin: 0, fontSize: 11.5, fontWeight: 700, color: theme.text.secondary }}>
            Feanor Games · Effective date / Yürürlük: 2026-12-29 · support@feanorgames.example
          </p>

          {preferTurkish ? [trSection, enSection] : [enSection, trSection]}

          <div
            style={{
              marginTop: 18,
              padding: '12px 14px',
              borderRadius: 12,
              backgroundColor: theme.surface.button,
              border: `1px solid ${theme.surface.panelBorder}`,
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 900, color: theme.text.primary }}>
              DE / ES / FR / PT Summary
            </div>
            {isPrivacy ? (
              <>
                <p style={summaryStyle}><strong>DE:</strong> BLOCK IN JAM nutzt Firebase (Auth, Firestore, App Check, Analytics, Crashlytics), AdMob und RevenueCat. Analyse ist in den Einstellungen abschaltbar; Kontolöschung erfolgt direkt über Einstellungen → Konto löschen.</p>
                <p style={summaryStyle}><strong>ES:</strong> BLOCK IN JAM usa Firebase, AdMob y RevenueCat. Puedes desactivar la analítica en Ajustes y borrar tu cuenta y datos permanentemente desde Ajustes → Eliminar cuenta.</p>
                <p style={summaryStyle}><strong>FR:</strong> BLOCK IN JAM utilise Firebase, AdMob et RevenueCat. Vous pouvez désactiver l&apos;analytique dans Réglages et supprimer votre compte via Réglages → Supprimer le compte.</p>
                <p style={summaryStyle}><strong>PT:</strong> BLOCK IN JAM utiliza Firebase, AdMob e RevenueCat. Você pode desativar análises em Ajustes e excluir sua conta permanentemente em Ajustes → Excluir conta.</p>
              </>
            ) : (
              <>
                <p style={summaryStyle}><strong>DE:</strong> Persönliche Lizenz, keine Barauszahlung virtueller Güter, faires Spiel auf Bestenlisten, Wiederherstellung von Käufen und jederzeitige Kontolöschung in den Einstellungen.</p>
                <p style={summaryStyle}><strong>ES:</strong> Licencia personal, artículos virtuales sin valor monetario, juego limpio en clasificaciones y eliminación de cuenta disponible en Ajustes.</p>
                <p style={summaryStyle}><strong>FR:</strong> Licence personnelle, objets virtuels sans valeur monétaire, fair-play dans les classements et suppression de compte dans Réglages.</p>
                <p style={summaryStyle}><strong>PT:</strong> Licença pessoal, itens virtuais sem valor monetário, jogo limpo nos placares e exclusão de conta disponível em Ajustes.</p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
