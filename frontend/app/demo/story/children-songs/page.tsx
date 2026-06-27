import fs from "fs";
import path from "path";
import ReactMarkdown from "react-markdown";
import "../common-story.css";

export default function SampleTwo() {
  const filePath = path.join(process.cwd(), "content", "children-songs.md");
  const markdownContent = fs.readFileSync(filePath, "utf8");

  return (
    <main className="mainContent">
      <ReactMarkdown>{markdownContent}</ReactMarkdown>
    </main>
  );
}
