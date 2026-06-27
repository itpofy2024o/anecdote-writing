"use client";
import "./privacy.css";
import React from "react";

const Privacy: React.FC = () => {
  return (
    <div className="terms-container">
      <h1>Privacy policy</h1>
      <p>Effective: May 21, 2025</p>

      <section>
        <p>
          We at Nocative, LLC (together with our affiliates, “Nocative”, “we”, “our” or “us”)
          respect your privacy and are committed to keeping secure
          any information we obtain from or about you.
          This Privacy Policy describes our practices with respect to
          Personal Data that collected when you use our website,
          applications, and services (collectively, “Services”).
        </p>
      </section>

      <section>
        <h1>1. Personal Data we collect</h1>
        <p>We collect personal data relating to you (“Personal Data”) as follows:</p>
        <p><strong>Personal Data You Provide:</strong></p>
        <ul>
          <li><strong>Account Information</strong>: When you created an account with us,
            we do not collect information like email, phone number, home address about you.
            Users must be 16 or older, per the Children’s Online Privacy Protection Act (COPPA). We do not knowingly collect data from users under 16.
            If we learn a user is under 16, we will delete their data.
          </li>
          <li>
            <strong>Communication Information</strong>: If you contact us (e.g., via email or social media), we collect your name,
            contact information, and message contents (“Communication Information”).
          </li>
        </ul>
        <p><strong>Personal Data from Services:</strong></p>
        <ul>
          <li>
            <strong>Usage Data</strong>: We collect information about your interactions, including content viewed, features used, time zone, country, access times, user agent, device type, and connection details.
          </li>
          <li>
            <strong>Cookies and Similar Technologies</strong>: We use cookies to operate Services, maintain preferences (even without an account), and improve experience. You can manage cookie preferences via browser settings.
          </li>
        </ul>
      </section>

      <section>
        <h1>2. How we use Personal Data</h1>
        <p>We use Personal Data to:</p>
        <ul>
          <li>Provide, analyze, and maintain Services (e.g., respond to inquiries).</li>
          <li>Prevent fraud, illegal activity, or misuse, and protect system security.</li>
          <li>Comply with legal obligations and protect the rights, privacy, safety, or property of users, Nocative, or third parties.</li>
          <li>Aggregate or de-identify Personal Data for analytics, feature improvement, or research, ensuring it cannot re-identify you unless required by law.</li>
        </ul>
      </section>

      <section>
        <h1>3. Retention</h1>
        <p>
          We retain Personal Data only as needed to provide Services, resolve disputes, ensure safety/security, or comply with legal obligations. Retention depends on:
        </p>
        <ul>
          <li>Purpose (e.g., service delivery).</li>
          <li>Data amount, nature, and sensitivity.</li>
          <li>Risk of harm from unauthorized use/disclosure.</li>
          <li>Legal requirements.</li>
        </ul>
      </section>

      <section>
        <h1>4. Security</h1>
        <p>
          We implement reasonable technical, administrative, and organizational measures to protect Personal Data from loss, misuse, or unauthorized access, disclosure, alteration, or destruction. However, no Internet or email transmission is fully secure. Use caution when sharing information. We are not responsible for circumvention of privacy settings or third-party website security.
        </p>
      </section>

      <section>
        <h1>5. How to contact us</h1>
        <p>Email us via the link on our website or message us on social media. For COPPA-related inquiries, contact us
          to review or delete data of users under 16. We value your feedback.</p>
      </section>
    </div>
  );
};

export default Privacy;
