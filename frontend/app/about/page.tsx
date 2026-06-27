"use client";
import React from "react";
import "./about.css";
import { useState } from "react";

interface DropDownProps {
  title: string;
  elaboration: string;
}

const Explanation: React.FC<DropDownProps> = ({ title, elaboration }) => {
  const [expandedQues, setExpandedQues] = useState<boolean>(false);
  return (
    <>
      <div style={{ padding: "0.8rem" }}>
        <button
          style={{ padding: "0.3rem", borderRadius: "15px", marginBottom: "0.5rem", cursor: "pointer" }}
          onClick={() => setExpandedQues(!expandedQues)}
        >
          {expandedQues ? `${title} ⬇️` : `${title} ⬆️`}
        </button>
        {expandedQues && (
          <p style={{ marginLeft: "0.5rem", lineHeight: "1.2rem", fontSize: "medium" }}>
            {elaboration}
          </p>
        )}
      </div>
    </>
  );
}

interface TreeNode {
  name: string;
  children: TreeNode[];
}

const generateTreeAscii = (node: TreeNode, depth: number = 0): string => {
  if (!node) return "";

  const indent = "  ".repeat(depth);
  let result = `${indent}|__ [${node.name}]\n`;

  if (node.children) {
    for (const child of node.children) {
      if (node.children.indexOf(child) == node.children.length - 1) {
        result += generateTreeAscii(child, depth + 1);
      } else {
        result += generateTreeAscii(child, depth + 1);
      }
    }
  }

  return result;
};

const AboutPage = () => {
  return (
    <div className="about-container">
      <section className="intro-section">
        <h1>About Us</h1>
        <p>
          Nocative dedicates to provide exceptional
          services and creating innovative solutions for our users.
          Our journey is driven by a commitment to excellence,
          creativity, and delight of our customers.
        </p>
      </section>

      <section className="base-runner">
        <h2>FAQs</h2>
        <Explanation
          title="What is Nocative? Who can benefit the most from it? "
          elaboration="Nocative is for people finding rewards for their 
          creativity."
        />
        <hr />
        <Explanation
          title="How can writer earn in 'Fiction'? "
          elaboration="You can earn if other users (readers) pay to access 
          their premium content on 'Fiction' for either time limited rental or permanent collection. 
          For instance, if writer 'Randiul' received 1000 USD in December for limited rental of his premium notes, he will 
          receive his cut of 900 usd on the 8th of the consecutive month - January." />
        <hr />
        <Explanation
          title="Why is your account registration unique from other common sites?"
          elaboration="We implemented an 'username+passwd+time-otp' strategy. 
          How registration works: an unique 'Display Name' 
          (for public view), an unique 'User Name' (for login), and a password of strong security. 
          With this 2FA approach, 
          users will be free from most of the common attacks like email hack and sms phishing." />
        <hr />
        <Explanation
          title="Why do we need to setup security questions? "
          elaboration="Password forgotten or needed to change, we need your 'User Name', 
          'T-otp code', and 'Security Questions' to verify your identity before 
          resetting your account; otherwise, anyone can pretend to be you and take 
          control of your Nocative assets." />
        <hr />
        {/* <Explanation
          title="When is T-otp code used? "
          elaboration="Change password, change subscription plan, and delete account." />
        <hr /> */}
        <Explanation
          title="What will happen if an user forgot his or her username? "
          elaboration="An username is the key identifier and ingredient for autentication. Once you lost it, 
          you will not be able to login." />
        <hr />
        <Explanation
          title="Supported Browsers: "
          elaboration="Brave, Chrome, Edge, Librewolf, and Safari" />
        <hr />
      </section>

      <section className="call-to-action-section">
        <h2>Join Us</h2>
        <p>
          We invite you to be part of our community
          and join us on our mission to revolutionize
          content creation and investment.
        </p>
        <small>Find us at <a style={{ fontWeight: "bold" }}
          href="mailto:pendia-community@protonmail.com">pendia-community@protonmail.com</a></small>
      </section>
    </div>
  );
};

export default AboutPage;
