import {
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type FormEvent,
  type Ref,
} from 'react';
import kaabaCourtyardPhoto from '../assets/images/kaaba_serene_courtyard_1796722136391.jpg';
import {
  contactCategories,
  contactInfo,
  countryDialCodes,
  MAX_CONTACT_MESSAGE_LENGTH,
  validateContactPayload,
  type ContactCategory,
  type ContactValidationErrors,
} from '../lib/contact';
import {
  gsap,
  registerGsapPlugins,
  ScrollTrigger,
  useIsomorphicLayoutEffect,
} from '../lib/motion/gsap-registry';
import { setScrollProperty } from '../lib/scroll-progress';
import { Icon } from './icon';

export type ContactFrame = {
  open(): void;
};

export function ContactSection({ ref }: { ref: Ref<ContactFrame> }) {
  const sectionRef = useRef<HTMLElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const launchRef = useRef<HTMLButtonElement>(null);
  const nameId = useId();
  const emailId = useId();
  const codeId = useId();
  const phoneId = useId();
  const messageId = useId();
  const honeypotId = useId();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [dialCode, setDialCode] = useState(countryDialCodes[0].dial);
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState<ContactCategory>(contactCategories[0]);
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [errors, setErrors] = useState<ContactValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  useImperativeHandle(
    ref,
    () => ({
      open() {
        const dialog = dialogRef.current;
        if (dialog && !dialog.open) dialog.showModal();
      },
    }),
    [],
  );

  useIsomorphicLayoutEffect(() => {
    if (!registerGsapPlugins()) return;
    const el = sectionRef.current;
    if (!el) return;

    const mm = gsap.matchMedia();

    mm.add(
      {
        standard: '(prefers-reduced-motion: no-preference)',
        isReduced: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const { isReduced } = context.conditions ?? {};

        if (isReduced) {
          setScrollProperty(el, '--contact-enter', '1');
          return;
        }

        ScrollTrigger.create({
          trigger: el,
          start: 'top 94%',
          end: 'top 58%',
          scrub: 0.45,
          onUpdate: (self) => {
            setScrollProperty(el, '--contact-enter', String(self.progress));
          },
          onLeaveBack: () => setScrollProperty(el, '--contact-enter', '0'),
          onLeave: () => setScrollProperty(el, '--contact-enter', '1'),
        });
      },
    );

    return () => {
      mm.revert();
    };
  }, []);

  function openDialog() {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }

  function closeDialog() {
    dialogRef.current?.close();
    launchRef.current?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = validateContactPayload({
      name,
      email,
      dialCode,
      phone,
      category,
      message,
    });
    setErrors(nextErrors);
    setSubmitError('');
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          dialCode,
          phone,
          category,
          message,
          website,
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | { ok?: boolean; referenceId?: string; error?: string; fields?: ContactValidationErrors }
        | null;

      if (!response.ok || !data?.ok) {
        if (data?.fields) setErrors(data.fields);
        setSubmitError(
          data?.error || 'تعذّر إرسال الرسالة في الوقت الحالي. لم تُفقد بياناتك، يرجى المحاولة مجدداً.',
        );
        return;
      }

      setSubmittedRef(data.referenceId || '');
    } catch {
      setSubmitError('تعذّر الاتصال بالخادم حالياً. لم تُفقد بياناتك، يرجى التحقق من الاتصال والمحاولة مجدداً.');
    } finally {
      setSubmitting(false);
    }
  }

  function resetForm() {
    setName('');
    setEmail('');
    setPhone('');
    setCategory(contactCategories[0]);
    setMessage('');
    setWebsite('');
    setErrors({});
    setSubmitError('');
    setSubmittedRef(null);
  }

  const charPercent = Math.min(100, Math.round((message.length / MAX_CONTACT_MESSAGE_LENGTH) * 100));
  const hasDirectContact = Boolean(contactInfo.emailValue || contactInfo.phoneValue);

  return (
    <section
      id="contact"
      ref={sectionRef}
      dir="rtl"
      lang="ar"
      className="contact-stage"
      aria-labelledby="contact-title"
    >
      <div className="contact-frame">
        <img
          className="contact-stage-photo"
          src={kaabaCourtyardPhoto.src}
          alt="الكعبة المشرفة في المسجد الحرام بمكة المكرمة"
          width={kaabaCourtyardPhoto.width}
          height={kaabaCourtyardPhoto.height}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
        />
        <div className="contact-stage-scrim" aria-hidden="true" />

        <div className="contact-card-content">
          <div className="contact-stage-copy">
            <h2 id="contact-title">لنبقِ هذا الإرث العلمي حيّاً للأجيال القادمة</h2>
            <p>هل واجهت خطأ في الأرشيف أو لديك ملاحظة أو مساهمة؟ يسعدنا تواصلك معنا.</p>
          </div>

          <button
            ref={launchRef}
            type="button"
            className="contact-launch"
            aria-haspopup="dialog"
            onClick={openDialog}
          >
            <span className="contact-launch-label">تواصل معنا</span>
            <span className="contact-launch-arrow" aria-hidden="true">
              <Icon name="arrow" />
            </span>
          </button>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        className="contact-dialog"
        aria-labelledby="contact-dialog-title"
        onClick={(event) => {
          if (event.currentTarget === event.target) closeDialog();
        }}
        onClose={() => launchRef.current?.focus()}
      >
        <div className="contact-dialog-panel">
          <header className="contact-dialog-bar">
            <h2 id="contact-dialog-title">تواصل معنا</h2>
            <button type="button" className="contact-dialog-close" aria-label="إغلاق" onClick={closeDialog}>
              <Icon name="close" />
            </button>
          </header>

          {submittedRef !== null ? (
            <div className="contact-success" role="status">
              <span className="contact-success-mark" aria-hidden="true">
                <span className="contact-diamond" />
              </span>
              <h3>شكرًا لتواصلك مع الأرشيف الرقمي</h3>
              <p>
                تم استلام رسالتك في تصنيف <strong>«{category}»</strong> بنجاح. سيتولى فريق الأرشيف مراجعتها
                والتواصل معك عبر البريد <bdi dir="ltr">{email}</bdi>.
              </p>
              {submittedRef && (
                <p className="contact-ref-pill">
                  رقم المرجع: <bdi dir="ltr">{submittedRef}</bdi>
                </p>
              )}
              <button type="button" className="contact-secondary-btn" onClick={resetForm}>
                إرسال رسالة جديدة
              </button>
            </div>
          ) : (
            <form className="contact-form" noValidate onSubmit={handleSubmit}>
              <div className="contact-honeypot" aria-hidden="true">
                <label htmlFor={honeypotId}>الموقع الإلكتروني</label>
                <input
                  id={honeypotId}
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(event) => setWebsite(event.target.value)}
                />
              </div>

              {submitError && (
                <p className="contact-form-alert" role="alert">
                  {submitError}
                </p>
              )}

              <div className="contact-field">
                <span className="contact-field-legend" id="contact-category-legend">
                  موضوع الرسالة
                </span>
                <div className="contact-category-chips" role="radiogroup" aria-labelledby="contact-category-legend">
                  {contactCategories.map((item) => {
                    const selected = category === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={submitting}
                        className={`contact-cat-chip${selected ? ' is-selected' : ''}`}
                        onClick={() => setCategory(item)}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="contact-field-pair">
                <div className="contact-field">
                  <label htmlFor={nameId}>الاسم الكامل</label>
                  <input
                    id={nameId}
                    type="text"
                    name="name"
                    autoComplete="name"
                    required
                    disabled={submitting}
                    placeholder="الاسم الثلاثي أو الكامل"
                    value={name}
                    aria-invalid={Boolean(errors.name)}
                    onChange={(event) => {
                      setName(event.target.value);
                      if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                    }}
                  />
                  {errors.name && <p className="contact-error" role="alert">{errors.name}</p>}
                </div>

                <div className="contact-field">
                  <label htmlFor={emailId}>البريد الإلكتروني</label>
                  <input
                    id={emailId}
                    type="email"
                    name="email"
                    autoComplete="email"
                    dir="ltr"
                    required
                    disabled={submitting}
                    placeholder="name@example.com"
                    value={email}
                    aria-invalid={Boolean(errors.email)}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                    }}
                  />
                  {errors.email && <p className="contact-error" role="alert">{errors.email}</p>}
                </div>
              </div>

              <div className="contact-field">
                <label htmlFor={phoneId}>
                  رقم الهاتف <span className="contact-optional">(اختياري)</span>
                </label>
                <div className="contact-phone-row">
                  <div className="contact-dial-wrap">
                    <select
                      id={codeId}
                      aria-label="رمز الدولة"
                      disabled={submitting}
                      value={dialCode}
                      onChange={(event) => setDialCode(event.target.value)}
                    >
                      {countryDialCodes.map((country) => (
                        <option key={country.iso} value={country.dial}>
                          {country.name} ({country.dial})
                        </option>
                      ))}
                    </select>
                    <Icon name="chevron" />
                  </div>
                  <input
                    id={phoneId}
                    type="tel"
                    name="phone"
                    autoComplete="tel-national"
                    dir="ltr"
                    disabled={submitting}
                    placeholder="50 000 0000"
                    value={phone}
                    aria-invalid={Boolean(errors.phone)}
                    onChange={(event) => {
                      setPhone(event.target.value);
                      if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                    }}
                  />
                </div>
                {errors.phone && <p className="contact-error" role="alert">{errors.phone}</p>}
              </div>

              <div className="contact-field">
                <div className="contact-label-row">
                  <label htmlFor={messageId}>تفاصيل الرسالة</label>
                  <span className="contact-char-count" aria-hidden="true">
                    <bdi>{message.length}</bdi> / <bdi>{MAX_CONTACT_MESSAGE_LENGTH}</bdi>
                  </span>
                </div>
                <textarea
                  id={messageId}
                  name="message"
                  rows={4}
                  maxLength={MAX_CONTACT_MESSAGE_LENGTH}
                  required
                  disabled={submitting}
                  placeholder="اكتب رسالتك أو استفسارك العلمي هنا بوضوح…"
                  value={message}
                  aria-invalid={Boolean(errors.message)}
                  onChange={(event) => {
                    setMessage(event.target.value);
                    if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
                  }}
                />
                <span className="contact-char-bar" aria-hidden="true">
                  <i style={{ width: `${charPercent}%` }} />
                </span>
                {errors.message && <p className="contact-error" role="alert">{errors.message}</p>}
              </div>

              <div className="contact-submit-row">
                <button type="submit" className="contact-submit" disabled={submitting}>
                  <span>{submitting ? 'جارٍ الإرسال…' : 'إرسال الرسالة'}</span>
                  <Icon name="arrow" />
                </button>
                <p className="contact-privacy-note">
                  تُستخدم بياناتك للرد على رسالتك فقط ولا تُشارك مع أي طرف خارجي.
                </p>
              </div>

              {hasDirectContact && (
                <p className="contact-dialog-channels">
                  {contactInfo.emailValue && (
                    <a href={`mailto:${contactInfo.emailValue}`} dir="ltr">{contactInfo.emailValue}</a>
                  )}
                  {contactInfo.phoneValue && (
                    <a href={`tel:${contactInfo.phoneValue.replace(/\s+/g, '')}`} dir="ltr">{contactInfo.phoneValue}</a>
                  )}
                </p>
              )}
            </form>
          )}
        </div>
      </dialog>
    </section>
  );
}
