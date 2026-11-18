import type { Chapter, QuizItem, Slide } from './types'
import { META } from './meta'
import * as c01 from './ch01'
import * as c02 from './ch02'
import * as c03 from './ch03'
import * as c04 from './ch04'
import * as c05 from './ch05'
import * as c06 from './ch06'
import * as c07 from './ch07'
import * as c08 from './ch08'
import * as c09 from './ch09'
import * as c10 from './ch10'
import * as c11 from './ch11'
import * as c12 from './ch12'

const BODY: { slides: Slide[]; quiz: QuizItem[] }[] = [c01, c02, c03, c04, c05, c06, c07, c08, c09, c10, c11, c12]

export const CHAPTERS: Chapter[] = META.map((m, i) => ({ ...m, slides: BODY[i].slides, quiz: BODY[i].quiz }))

export const chapterByN = (n: number): Chapter | undefined => CHAPTERS.find((c) => c.n === n)

export const TOTALS = {
  chapters: CHAPTERS.length,
  slides: CHAPTERS.reduce((a, c) => a + c.slides.length, 0),
  labs: CHAPTERS.reduce((a, c) => a + c.slides.filter((s) => s.lab).length, 0),
  quiz: CHAPTERS.reduce((a, c) => a + c.quiz.length, 0)
}

export type { Chapter, Slide, QuizItem } from './types'
