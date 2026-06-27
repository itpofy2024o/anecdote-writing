"use client";
import "./terms.css";
import React from "react";

const Terms: React.FC = () => {
  return (
    <div className="terms-container">
      <h1>Terms of Service</h1>
      <p>Effective: Mar 28, 2026</p>

      <section>
        <p>
          Welcome to Nocative, a content-hosting platform where creators
          build, showcase, and exchange unique digital content
          in a protected, secure
          environment. By using Nocative’s Services,
          you agree to these Terms of Use (“Terms”) and accept associated rights and responsibilities.
          These Terms apply to all users: creators, buyers, registered users, and non-authenticated users.
        </p>
      </section>

      <section>
        <h1>1. Account Registration and Access</h1>
        <p>
          <strong>1.1 General Browsing Access:</strong><br />
          The public may browse Nocative-hosted content after authentication. Registration is required to create, purchase, or interact with content.
        </p>
        <p>
          <strong>1.2 Age Requirement:</strong><br /> Users must be 16 or older,
          per the Children’s Online Privacy Protection Act (COPPA).
          Users under 16 are prohibited from registering or using Nocative’s Services.
          We recommend users under 18 seek parental guidance for safe usage and income management.
        </p>
        <p>
          <strong>1.3 Registration Requirements:</strong><br /> No Know-Your-Customer (KYC) verification is
          required for registration. Users need not provide real names or addresses. Optional KYC
          is available to gain Verified Seller status, enhancing credibility.
        </p>
        <p>
          <strong>1.4 Account Security and Deactivation:</strong><br /> Users are responsible
          for protecting account credentials.
          Creators may delete unsold content and deactivate accounts without full deletion.
        </p>
        <p>
          <strong>1.5 Reactivate Deactivated Account:</strong><br /> Users are required
          to have Time-based OTP code enabled.
          Only if security questions are verified can a deactivated account be restored.
        </p>
      </section>

      <section>
        <h1>2. Content Ownership, Authorship, and Intellectual Property</h1>
        <p>
          <strong>2.1 User-Created Content:</strong><br /> Creators retain authorship
          and intellectual property rights
          for their content, securing recognition and protection even after sale.
        </p>
        <p>
          <strong>2.2 Content Deletion by Creator:</strong><br /> Creators may delete unsold content.
          Nocative ceases protecting intellectual property of deleted content.
        </p>
      </section>

      <section>
        <h1>3. Termination and Account Suspension</h1>
        <p>
          <strong>3.1 User-Initiated Termination:</strong><br/> Users may deactivate accounts, retaining historical access as needed.
        </p>
        <p>
          <strong>3.2 Nocative’s Right to Suspend or Terminate Accounts:</strong><br/> Nocative
          may suspend/remove content or accounts violating Terms, infringing rights,
          or contravening laws/guidelines.
        </p>
      </section>

      <section>
        <h1>4. Dispute Resolution and Governing Law</h1>
        <p>
          <strong>4.1 Informal Resolution:</strong><br/> Users agree to contact Nocative for informal dispute resolution before escalating.
        </p>
        <p>
          <strong>4.2 Governing Law:</strong><br/> Terms are governed by applicable laws in your region (e.g., New Mexico/Wyoming for U.S. users).
        </p>
        <p>
          <strong>
            4.3 Audit Rights:
          </strong><br/>
          Pendia LLC may request documentation (e.g., analytics, sales records) to verify compliance with license terms within 7 days of request. KYC-verified users must provide requested data. Failure to comply may result in termination of license's validity.
        </p>
      </section>

      <section>
        <h1>5. Updates to These Terms</h1>
        <p>
          <strong>5.1 Changes to Terms:</strong><br/> Nocative may update Terms to reflect service improvements,
          regulatory changes, or security enhancements, with 30 days’ notice for material changes.
        </p>
        <p>
          <strong>5.2 Acceptance of Updated Terms:</strong><br/> Continued use post-update signifies acceptance.
        </p>
        <p>
          Thank you for joining the Nocative community. We’re committed to a safe, secure, and creative environment honoring your rights and work.
        </p>
      </section>
    </div>
  );
};

export default Terms;
