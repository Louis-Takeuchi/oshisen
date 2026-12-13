"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { isArchive } from "@/lib/site-phase";
import styles from "./service-introduction.module.css";

const steps = [
  {
    title: "政策の比較",
    description:
      "政策の質問に答え、候補者の回答と一問ずつ比較します。賛否だけでなく、理由や条件も確認できます。",
    note: isArchive
      ? "候補者と同じ共通6問＋選挙区2問（計8問）に答えられます。2026年の選挙で、候補者の回答と対談動画を掲載しました。"
      : "候補者と同じ共通6問＋選挙区2問（計8問）に答えられます。候補者の回答を掲載しています。",
    href: "/diagnosis",
    link: "政策の質問へ",
  },
  {
    title: "本人の話",
    description:
      "共通のインタビューで、本人の経験や判断の理由を紹介します。政策を考える背景を知ることができます。",
    note: isArchive
      ? "共通インタビュー6問と、2026年の選挙で収録した動画インタビューを公開しています。"
      : "共通インタビュー6問と、動画インタビューを公開中です。",
    href: "/stories",
    link: "インタビュー項目へ",
  },
  {
    title: "出典の確認",
    description:
      "要約から文字起こしや動画の全編へ進み、発言の前後を確認できます。",
    note: "原文・動画と発言趣旨を確認し、出典とともに掲載する予定です。",
    href: "/sources",
    link: "情報源・掲載状況へ",
  },
] as const;

function PolicyDiagram() {
  return (
    <div className={styles.policyDiagram}>
      <div className={`${styles.topicRow} ${styles.node}`}>
        <span>路線バス</span>
        <span>TX延伸</span>
        <span>医療</span>
        <span>ほか5問</span>
      </div>
      <div className={`${styles.question} ${styles.node}`}>
        <span className={styles.nodeLabel}>政策について</span>
        <strong>同じ質問</strong>
      </div>
      <div className={styles.branch} aria-hidden="true" />
      <div className={styles.answerPair}>
        <div className={`${styles.answer} ${styles.node}`}>
          <span className={styles.personIcon} aria-hidden="true" />
          <strong>あなたの回答</strong>
          <span>7段階・保留もできる</span>
        </div>
        <div className={`${styles.answer} ${styles.node}`}>
          <span className={styles.personIcon} aria-hidden="true" />
          <strong>候補者の回答</strong>
          <span>7段階＋理由を掲載</span>
        </div>
      </div>
      <div className={`${styles.result} ${styles.node}`}>一問ずつ比較</div>
    </div>
  );
}

function InterviewDiagram() {
  return (
    <div className={styles.interviewDiagram}>
      <div className={`${styles.recording} ${styles.node}`}>
        <span className={styles.nodeLabel}>共通インタビュー</span>
        <strong>本人のことば</strong>
        <div className={styles.waveform} aria-hidden="true">
          {[20, 36, 22, 54, 38, 68, 42, 26, 60, 78, 36, 56, 28, 48, 20].map(
            (height, index) => (
              <i
                key={index}
                style={{
                  height: `${height}%`,
                  animationDelay: `${index * 45}ms`,
                }}
              />
            ),
          )}
        </div>
        <span className={styles.recordingNote}>
          {isArchive ? "動画インタビュー・2026年の選挙で収録" : "動画インタビュー・公開中"}
        </span>
      </div>
      <div className={styles.interviewTopics}>
        <div className={styles.node}>
          <span>01</span>
          <strong>経験</strong>
        </div>
        <div className={styles.node}>
          <span>02</span>
          <strong>選択</strong>
        </div>
        <div className={styles.node}>
          <span>03</span>
          <strong>理由・条件</strong>
        </div>
      </div>
      <p className={`${styles.diagramCaption} ${styles.node}`}>
        共通の項目で、話の内容を整理
      </p>
    </div>
  );
}

function SourceDiagram() {
  return (
    <div className={styles.sourceDiagram}>
      <div className={`${styles.sourceDocument} ${styles.node}`}>
        <span className={styles.documentNumber}>01</span>
        <div>
          <strong>発言の要約</strong>
          <span>内容の概要</span>
        </div>
        <span className={styles.documentIcon} aria-hidden="true">
          ≡
        </span>
      </div>
      <span className={styles.sourceArrow} aria-hidden="true">
        ↓
      </span>
      <div className={`${styles.sourceDocument} ${styles.node}`}>
        <span className={styles.documentNumber}>02</span>
        <div>
          <strong>文字起こし</strong>
          <span>前後の発言・文脈</span>
        </div>
        <span className={styles.documentIcon} aria-hidden="true">
          ≡
        </span>
      </div>
      <span className={styles.sourceArrow} aria-hidden="true">
        ↓
      </span>
      <div className={`${styles.sourceDocument} ${styles.node}`}>
        <span className={styles.documentNumber}>03</span>
        <div>
          <strong>動画の全編</strong>
          <span>本人の声・全編</span>
        </div>
        <span className={styles.audioIcon} aria-hidden="true">
          ▂▆▃▇▂
        </span>
      </div>
      <p className={`${styles.diagramCaption} ${styles.node}`}>
        掲載する情報には、出典を明記
      </p>
    </div>
  );
}

export function ServiceIntroduction() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [inView, setInView] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const current = steps[step];

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.25 },
    );
    if (stage.current) observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !inView) return;
    const timer = window.setTimeout(() => {
      if (step === steps.length - 1) setPlaying(false);
      else setStep((previous) => previous + 1);
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [playing, inView, step]);

  function selectStep(next: number) {
    setPlaying(false);
    setStep(next);
  }

  return (
    <section
      id="discover"
      className={styles.introduction}
      aria-labelledby="introduction-title"
    >
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>サービス紹介</p>
          <h2 id="introduction-title">オシセンについて</h2>
        </div>
        <p>
          政策への考え方と、本人が語る経験。
          <br />
          2つの情報から、政治家を知るサービスです。
        </p>
      </div>
      <div className={styles.stage} ref={stage} data-in-view={inView}>
        <div className={styles.stepMenu} role="group" aria-label="紹介する機能">
          {steps.map((item, index) => (
            <button
              key={item.title}
              id={`intro-step-${index}`}
              type="button"
              aria-pressed={step === index}
              aria-controls="introduction-panel"
              onClick={() => selectStep(index)}
            >
              <span>0{index + 1}</span>
              {item.title}
              <span className={styles.stepMark} aria-hidden="true">
                ↗
              </span>
            </button>
          ))}
        </div>
        <div
          id="introduction-panel"
          role="region"
          aria-labelledby={`intro-step-${step}`}
          className={styles.panel}
        >
          <div
            className={styles.visual}
            data-scene={step}
            key={`visual-${step}`}
          >
            <span className={styles.visualLabel}>サービスの仕組み</span>
            {step === 0 ? (
              <PolicyDiagram />
            ) : step === 1 ? (
              <InterviewDiagram />
            ) : (
              <SourceDiagram />
            )}
          </div>
          <div className={styles.explanation} key={`explanation-${step}`}>
            <span className={styles.chapterNumber}>
              0{step + 1}
              <span> / 03</span>
            </span>
            <h3>{current.title}</h3>
            <p>{current.description}</p>
            <div className={styles.preparation}>
              <span>{isArchive ? "掲載したもの" : "現在の公開状況"}</span>
              <p>{current.note}</p>
            </div>
            <Link className={styles.detailLink} href={current.href}>
              {current.link}
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
        <div className={styles.controls}>
          <button
            type="button"
            className={styles.playButton}
            aria-pressed={playing}
            onClick={() => {
              if (!playing && step === steps.length - 1) setStep(0);
              setPlaying((previous) => !previous);
            }}
          >
            <span aria-hidden="true">{playing ? "Ⅱ" : "▶"}</span>
            {playing ? "自動再生を停止" : "紹介を自動再生"}
          </button>
          <div className={styles.paging}>
            <button
              type="button"
              aria-label="前の紹介"
              disabled={step === 0}
              onClick={() => selectStep(step - 1)}
            >
              ←
            </button>
            <span>0{step + 1} / 03</span>
            <button
              type="button"
              aria-label="次の紹介"
              disabled={step === steps.length - 1}
              onClick={() => selectStep(step + 1)}
            >
              →
            </button>
          </div>
        </div>
      </div>
      <div className={styles.footnote}>
        <Image
          src="/mascot/kikumaru.webp"
          alt="きくまる"
          width={88}
          height={55}
          unoptimized
        />
        <p>
          政策への考え方や、本人が語る経験を紹介しています。
          <br className={styles.mobileBreak} />
          情報をもとに、利用者自身が判断できます。
        </p>
      </div>
    </section>
  );
}
