# 爵士鼓譜格式

## 讀稿與格式

轉正標題與文字，依原頁碼排序，跨頁核段落、小節線與反覆。缺頁、重複或裁邊影響路線時，指出相鄰頁與小節。先釐清弱起、拍號與明示速度，再按譜位、符頭、符幹、連桿、附點和休止辨各聲部。

採用共用圖例，遇原稿圖例、明確標籤或曲主指定才覆寫，例外與範圍集中記一次。可辨的手寫鼓件仍填標準 instrument，另存可讀的符頭、位置及附標。逐聲部區分叉頭、整段劃除、休止、聲部間隙及空白稿紙。跳過段落只留來源註記，劃除或不明長度的空白不增加時間。核每段首尾、同拍鼓鈸與踏板、過門與小節總長。已由結構記錄的節奏、力度或譜位免逐擊解說。

鼓譜的 `kind` 是 `"drums"`，另有曲名 `title` 與依演奏順序排列的 `measures`。可附已知的 `artist`、`composer`、`bpm`、`timeSignature`。BPM 是四分音符每分鐘拍數，可用 10–400 內的小數。拍號寫成例如 `[6,8]`，其小節長度為 3 個四分音符。

每小節必有 `hits` 陣列。段落起點用 `section`。小節長度依序取該小節的 `duration`、該小節的 `timeSignature`、全曲拍號；局部拍號只對本小節生效。原譜缺拍號但可核對長度時，填入實際長度。每筆擊與休止的 `start` 自本小節 0 起算，`duration` 為正數書寫時值，兩者皆以四分音符為單位且事件須落在小節內。例如 6/8 的最後一個八分音符從 2.5 開始，時值為 0.5。

| 資料 | 寫法 |
| --- | --- |
| 打擊 | 每擊一筆 `{start,duration,instrument}`。同拍不同鼓件保留相同 start。聲部 `voice` 可填 1–8。 |
| 鼓件 | `kick` 大鼓、`snare` 小鼓、`rim` 鼓邊、`tomHigh`／`tomMid`／`tomLow`／`floorTom` 各通鼓、`cowbell` 牛鈴。 |
| 鈸與踏板 | `crash1`／`crash2` 對應已分號的兩面 Crash，同在上加一線；未分號用 `crash`。 `hiHatClosed`／`hiHatOpen`／`hiHatPedal`、`ride`／`rideBell`、`crash`、`splash`、`china`。 |
| 書寫位置 | `head` 可用 `normal`、`cross`、`circleCross`、`diamond`、`slash`、`star`。最下線 staffStep 為 0，每往上一間或一線加 1，可填 −16 至 24。鼓件不明用 `unknown`，可呈現在譜上，播放時靜音。 |
| 上方附標 | 叉頭上方另有空圈用 `{"head":"cross","markAbove":"openCircle"}`。圈住叉用 `{"head":"circleCross"}`，星形用 `{"head":"star"}`。依[共用圖例](drum-legend.json)辨認鼓件。圈住叉、星形等有明確來源對照時保留對應音色；無法辨認的符號用 unknown。 |
| 重音 | 在原稿「>」對應的擊點填 `accent: true`。同拍不同擊可以有各自力度，普通擊可省略此欄。 |
| 明示休止 | 小節的 `rests` 內記 `{start,duration,voice?}`。單純空隙保持無事件；有小節線與已知長度的空小節使用 `hits: []`。 |
| 原稿註記 | 全曲 `sourceNotes` 內記 `{status,text,page?,measure?,start?}`。status 用 `text` 表原文、`uncertain` 表疑義、`skipped` 表略過。頁與小節從 1 起算，start 需搭配 measure。註記會隨樂譜分享，只寫適合讀者看到的資訊。 |

同一份譜上限 1,024 小節、16,000 個擊與休止合計、1,024 則來源註記與 600 KiB JSON。只見劃除或位置不明的稿段時，保留私人草稿；只有來源註記而無小節無法製成 .drmd。

## 反覆與跳段

每個演奏小節可加 `repeatSigns: [{edge:"start"|"end",text:string}]`，保留原文與起訖。遇 %，在該節抄入同前節的鼓擊及休止，保留完整小節長度；多小節休止按數字保留各節。依[跨頁與兩房例](../../drmusic-score/references/repeats.md)核對跳後第一擊及總拍數。

## 進唱提示

逐句保留原字、標點、原行及段別。延唱跨擊或跨節只寫起唱一次。僅知句首拍時整句寫一筆，僅知段落時說明定位層級。模糊字標頁行，不補猜、不搜尋歌詞。提示不增加鼓擊或休止。無詞省略下列欄位。

| 資料 | 寫法 |
| --- | --- |
| 逐拍歌詞 | 小節的 `lyrics` 每筆為 `{start,text,verse?}`。start 以四分音符拍從 0 起算；verse 從第 1 段起算。只記原稿可查的起唱位置。 |
| 段落歌詞 | 只能定位到樂段或譜行時，把原詞逐行放在該段或譜行第一小節的 `sectionLyrics: string[]`。每小節最多 32 行，每行最多 256 個 UTF-16 單位。沒有印段名也可放詞；僅在原稿有段名時填 `section`。若只知道頁碼，在來源核對說明保存原文與頁碼，不指定小節。 |

## 原曲校訂

曲主指定既有譜時，從同帳號曲目詳情核對原 ID、最新 revision、完整 hits 與聲部。若無法讀回，先取得可靠版本與資料，勿猜索引或另建一首。

- 只補已確認的重音，用 `drm_correct_drum_score({id,revision,hitMarks:[{measure,hitIndex,accent:true}]})`。measure 從 1 起，hitIndex 是該版該節 hits 中從 0 起的索引，先分辨同拍鼓件和聲部。此模式只送 hitMarks 與識別、版本欄位。
- 其餘校訂需曲主授權整譜寫回。合併已核對的修改後，送 `drm_correct_drum_score` 的原 id、revision 和全部 `measures`，保留未改小節。保留原註記時省略 sourceNotes。不可送局部 measures 或混用 hitMarks。

成功後讀回對照擊點、重音、來源形狀與休止，交付原曲連結。版本衝突或回覆中斷時先讀回同 ID，已完成就停止，否則按新版本重新定位並核對。

## 鼓點示例

以下自編的兩小節為 2/4。第一小節的第一拍同時擊大鼓和帶重音的閉鈸，第二拍全休止；第二小節為通鼓過門。

```json
{
  "kind": "drums",
  "title": "兩小節鼓點練習",
  "timeSignature": [2, 4],
  "measures": [
    {"section":"主節奏","hits":[
      {"start":0,"duration":1,"instrument":"kick","voice":2},
      {"start":0,"duration":1,"instrument":"hiHatClosed","head":"cross","staffStep":9,"accent":true,"voice":1}
    ],"rests":[{"start":1,"duration":1}]},
    {"section":"過門","hits":[
      {"start":0,"duration":0.5,"instrument":"tomHigh"},
      {"start":0.5,"duration":0.5,"instrument":"tomMid"},
      {"start":1,"duration":1,"instrument":"floorTom"}
    ]}
  ]
}
```
