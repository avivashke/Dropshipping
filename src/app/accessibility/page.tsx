import type { Metadata } from "next";
import { LegalPage } from "@/components/legal";

export const metadata: Metadata = {
  title: "Accessibility Statement (IS 5568)",
  description: "Quietfold accessibility conformance under Israeli Standard IS 5568 / WCAG 2.1 Level AA.",
};

export default function AccessibilityPage() {
  return (
    <LegalPage title="Accessibility / הצהרת נגישות" updated="04 December 2026">
      <section>
        <h2>ת&quot;י 5568 ו-WCAG 2.1 Level AA</h2>
        <p>
          חנות <strong>Quietfold</strong> עומדת בדרישות תקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות),
          התשע&quot;ג–2013 ותקן ישראלי ת&quot;י 5568 ברמה AA.
        </p>
        <ul>
          <li>קישור דילוג לתוכן הראשי (Skip to Content) ותפריט נגישות צף (<code>Alt+A</code>) להגדלת טקסט, ניגודיות גבוהה, הדגשת קישורים, עצירת אנימציות וגופן קריא.</li>
          <li>תפעול מלא במקלדת, כולל לכידת מוקד (Focus Trap) בסל הקניות וניווט Escape.</li>
          <li>תמיכה במעבר דו-לשוני מלא לעברית וכיווניות RTL, ושמירה על ניגודיות צבעים תקנית (4.5:1 ומעלה).</li>
        </ul>
      </section>

      <section>
        <h2>Accessibility Coordinator · רכז נגישות</h2>
        <p>
          <strong>Name:</strong> אביב אשכנזי (Aviv Ashkenazi)
          <br />
          <strong>Email:</strong> <a href="mailto:avivashke95@gmail.com">avivashke95@gmail.com</a>
          <br />
          <strong>Statement Date:</strong> 04.12.2026
        </p>
      </section>
    </LegalPage>
  );
}
