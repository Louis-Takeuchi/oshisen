import Image from "next/image";
import {
  getTeamAnswer,
  teamMembers,
  teamQuestions,
  type TeamQuestionId,
} from "@/lib/team";
import styles from "./team-section.module.css";

function QuestionCard({
  question,
  index,
}: {
  question: { readonly id: TeamQuestionId; readonly label: string };
  index: number;
}) {
  return (
    <article
      className={styles.question}
      aria-labelledby={`team-question-${question.id}`}
    >
      <h3 id={`team-question-${question.id}`}>
        <span className={styles.questionNumber} aria-hidden="true">
          Q{String(index + 1).padStart(2, "0")}
        </span>
        {question.label}
      </h3>
      <dl className={styles.answers}>
        {teamMembers.map((member) => {
          const answer = getTeamAnswer(member, question.id);
          return (
            <div key={member.id} data-member={member.id}>
              <dt>
                <a href={`#team-${member.id}`}>{member.fullName}</a>
                {answer && (
                  <span className={styles.answerSource}>本人回答</span>
                )}
              </dt>
              <dd>
                {answer ? (
                  <p className={styles.answerText}>{answer}</p>
                ) : (
                  <p className={styles.pending}>本人の回答を準備中</p>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </article>
  );
}

export function TeamSection() {
  const hasAnswers = teamMembers.some((member) =>
    teamQuestions.some((question) => getTeamAnswer(member, question.id)),
  );
  return (
    <section id="team" className={styles.team} aria-labelledby="team-title">
      <div className={styles.sectionHeading}>
        <div>
          <p className={styles.eyebrow}>運営体制</p>
          <h2 id="team-title">運営メンバー</h2>
        </div>
      </div>
      <p className={styles.intro}>
        運営メンバーの担当業務と、本人から寄せられたプロフィールを紹介します。
      </p>

      <div className={styles.members}>
        {teamMembers.map((member) => (
          <article
            id={`team-${member.id}`}
            key={member.id}
            className={styles.member}
            data-member={member.id}
            aria-labelledby={`team-${member.id}-name`}
          >
            <figure className={styles.portrait}>
              <Image
                src={member.photo.src}
                alt={`オシセン ${member.role} ${member.fullName}の写真`}
                width={member.photo.width}
                height={member.photo.height}
                style={{ objectPosition: member.photo.position }}
                className={styles.photo}
                unoptimized
              />
              <figcaption className={styles.role}>{member.role}</figcaption>
            </figure>
            <div className={styles.memberBody}>
              <div className={styles.nameRow}>
                <h3 id={`team-${member.id}-name`}>{member.fullName}</h3>
                <a
                  href={member.photo.src}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.photoLink}
                >
                  写真を大きく見る <span aria-hidden="true">↗</span>
                  <span className="sr-only">（新しいタブで開きます）</span>
                </a>
              </div>
              {getTeamAnswer(member, "personality") && (
                <div className={styles.selfDescription}>
                  <span>自分をひと言で / 本人回答</span>
                  <p>「{getTeamAnswer(member, "personality")}」</p>
                </div>
              )}
              <p className={styles.headline}>{member.headline}</p>
              <ul className={styles.tags} aria-label={`${member.fullName}の担当`}>
                {member.responsibilities.map((responsibility) => (
                  <li key={responsibility.label}>{responsibility.label}</li>
                ))}
              </ul>
              <dl className={styles.responsibilities}>
                {member.responsibilities.map((responsibility) => (
                  <div key={responsibility.label}>
                    <dt>{responsibility.label}</dt>
                    <dd>{responsibility.description}</dd>
                  </div>
                ))}
              </dl>
              {member.career && member.career.length > 0 && (
                <div className={styles.career}>
                  <h4 id={`team-${member.id}-career`}>経歴</h4>
                  <ul aria-labelledby={`team-${member.id}-career`}>
                    {member.career.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
              <a className={styles.memberLink} href="#team-qa">
                人となりのQ&Aへ <span aria-hidden="true">↓</span>
              </a>
            </div>
          </article>
        ))}
      </div>
      <p className={styles.factNote}>
        写真・名前・担当・経歴は、運営メンバー本人から提供された情報です。サービスを運営する2人を知っていただくために掲載しています。
      </p>

      <section
        id="team-qa"
        className={styles.humanity}
        aria-labelledby="team-qa-title"
      >
        <p className={styles.eyebrow}>BEYOND THE ROLE / 肩書きの、その先へ</p>
        <h2 id="team-qa-title">メンバーのQ&A</h2>
        <p className={styles.intro}>
          休日のこと、好きなこと、迷ったときのこと。
          <br />
          候補者の紹介と同じように、私たちにも聞いてみました。
          本人の言葉から人となりを知っていただけるよう、受け取った回答を掲載しています。
        </p>
        <p className={styles.answerNotice}>
          <span>
            {hasAnswers ? "本人のことばで更新" : "Q&Aはただいま準備中"}
          </span>
          {hasAnswers
            ? "掲載している回答は本人からのものです。未回答の項目は、準備中と表示しています。"
            : "まずは質問をご紹介。性格や趣味、考え方については、本人の回答を受け取ってから掲載します。"}
        </p>
        <div className={styles.questionList}>
          {teamQuestions.slice(0, 3).map((question, index) => (
            <QuestionCard key={question.id} question={question} index={index} />
          ))}
        </div>
        <details className={styles.moreQuestions}>
          <summary>
            <span>もう少し深く、聞いてみる</span>
            <span className={styles.moreLabel}>
              考え方・きっかけなど、あと4問
            </span>
          </summary>
          <div className={styles.questionList}>
            {teamQuestions.slice(3).map((question, index) => (
              <QuestionCard
                key={question.id}
                question={question}
                index={index + 3}
              />
            ))}
          </div>
        </details>
      </section>
    </section>
  );
}
