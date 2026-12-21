import React from "react";
import { Flower2, MountainSnow, Sun, MoonStar, Heart, Sailboat } from "lucide-react";

export const papers = {
  lilac: { name: "Midnight", icon: MoonStar },
  peach: { name: "Sunrise", icon: Sun },
  mint: { name: "Summit", icon: MountainSnow },
  pink: { name: "Blossom", icon: Flower2 },
  sky: { name: "Voyage", icon: Sailboat },
  butter: { name: "Love", icon: Heart },
};

export function Brand() {
  return (
    <div className="brand">
      <svg viewBox="0 0 46 40" width="45" height="40" aria-hidden="true">
        <g transform="rotate(-9 21 22)">
          <rect x="2" y="10" width="36" height="26" rx="6" fill="#5c49bc" />
          <path d="m3 14 15 11q2 1.4 4 0l15-11" stroke="#fbfaf7" strokeWidth="2.3" fill="none" />
          <path d="M4 34 15 23m21 11L25 23" stroke="#fbfaf7" strokeWidth="1.6" fill="none" />
        </g>
        <path
          d="M35 0Q36 10 45 11Q36 12 35 22Q34 12 25 11Q34 10 35 0"
          fill="#ffb353"
          stroke="#fbfaf7"
          strokeWidth="1.6"
        />
      </svg>
      FutureBox
    </div>
  );
}

export function Stamp({ paper }) {
  const Icon = papers[paper].icon;
  return (
    <span className={`stamp ${paper}`} aria-hidden="true">
      <span>
        <Icon strokeWidth={1.55} />
      </span>
    </span>
  );
}

export function Envelope() {
  return (
    <div className="art" aria-hidden="true">
      <svg className="orbit" viewBox="0 0 460 275" fill="none">
        <path
          d="M-10 180 Q45 216 81 180 T41 132 C51 182 173 99 222 123 C288 153 409 153 443 42"
          stroke="#9881ce"
          strokeDasharray="5 7"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="m401 51 52-27-21 44-8-20z"
          fill="#faf8ff"
          stroke="#6655ab"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="m424 48 29-24-36 19 3 17z"
          fill="#c5b9f8"
          stroke="#6655ab"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <g fill="#8165db">
          <path d="M87 28 Q89 42 101 44 Q89 46 87 60 Q85 46 73 44 Q85 42 87 28" />
          <path d="M397 185 Q399 202 415 204 Q399 206 397 223 Q395 206 379 204 Q395 202 397 185" />
        </g>
        <path
          d="M39 78 Q41 89 51 91 Q41 93 39 104 Q37 93 27 91 Q37 89 39 78 M360 43Q362 51 369 52Q362 53 360 62Q358 53 351 52Q358 51 360 43"
          fill="#ffac3d"
        />
      </svg>
      <div className="envelope">
        <div className="back"></div>
        <div className="note">
          <div className="postmark">
            <span>FUTUREBOX</span>✦<span>AIR MAIL</span>
          </div>
          <b>To my future self</b>
          <i></i>
          <i></i>
          <i></i>
        </div>
        <div className="fold"></div>
        <div className="flap"></div>
        <div className="seal">
          <Heart strokeWidth={1} fill="currentColor" />
        </div>
      </div>
    </div>
  );
}
