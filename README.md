# FBAIS

**For Better AI Scientist**는 자료 수집부터 보고서 기획, 작성, 검증, 자기개선과 버전 관리까지 한곳에서 진행하는 웹 앱입니다. 보고서에 생성된 그림을 포함하고 Word(.docx), Markdown(.md), 한글(.hwpx) 형식으로 내려받을 수 있습니다.

## 내 컴퓨터에서 실행하기

Git과 Python 3가 설치된 PC에서 PowerShell을 열고 아래 명령을 한 줄씩 실행합니다. 처음 두 줄은 저장소를 처음 내려받을 때만 필요합니다.

```powershell
git clone https://github.com/sechs11/FBAIS.git
cd FBAIS
python -m http.server 8000 --bind 127.0.0.1
```

[http://127.0.0.1:8000/](http://127.0.0.1:8000/)을 Chrome 또는 Edge에서 엽니다. 서버를 끌 때는 PowerShell에서 **Ctrl+C**를 누릅니다. Windows에서 `python`을 찾지 못하면 `py -m http.server 8000 --bind 127.0.0.1`을 사용하세요.

이미 소스가 있다면 `index.html`과 `agent-bridge.js`가 함께 있는 폴더에서 서버만 실행하면 됩니다. 별도의 패키지 설치나 빌드는 필요 없습니다. 포트 번호를 바꾸면 브라우저가 별도의 저장 공간을 사용하므로 기존 작업을 이어갈 때는 같은 주소를 사용하세요.

## 첫 보고서 만들기

1. **Research 버전관리 → 보관 폴더 연결**에서 보고서를 저장할 폴더를 선택합니다. 소스 저장소 밖에 있는 개인 폴더를 권장합니다. 전체 자율화를 실행하려면 쓰기 권한이 필요합니다.
2. **Search Engine**에서 자료를 수집하거나 **Research 작성**에서 주제를 입력합니다. 초기 보고서는 **파일(원본 유지)**로 첨부하거나 **Word**로 전환하여 작성합니다.
3. 원하는 단계 또는 **전체 자율화**를 실행합니다. 상단 **코덱스 작업 → 요청 복사**를 눌러 이 탭을 열어 둔 Codex 채팅에 보냅니다. 처리 중에는 탭을 새로고침하지 마세요.
4. 결과를 검토하고 필요한 형식으로 다운로드합니다. 저장한 보고서는 **Research 버전관리**에서 다시 열 수 있습니다.

### AI 요청이 대기 중일 때

이 버전은 별도의 API 키 없이 Codex 채팅에서 검색과 작성을 수행합니다. 웹 서버는 화면과 파일만 제공합니다. 버튼을 누른 후 채팅에서 실행 요청을 보내야 합니다.

- **페이지 도구를 지원하는 환경**에서는 같은 탭을 열어 둔 채 복사한 요청을 보냅니다. 검색이나 근거 검증에는 웹 검색을 사용할 수 있어야 합니다.
- **일반 브라우저**에서는 **코덱스 작업 → 작업 내용 복사**로 대기 중인 작업을 채팅에 전달합니다. 필요한 첨부파일은 작업 카드에서 내려받아 함께 전달하세요. 응답에서 JSON만 복사한 뒤 **페이지 도구를 사용할 수 없을 때 → 에이전트 결과 JSON → 결과 반영**을 사용합니다. 여러 단계가 대기하면 각 작업에 맞는 응답을 순서대로 반영합니다.
- **보관 폴더 연결이 안 될 때**는 PC의 Chrome 또는 Edge에서 위 주소를 직접 열고 쓰기 가능한 폴더를 선택하세요. 미리보기 창이나 모바일에서는 폴더 선택이 제한될 수 있습니다.

검색 자료와 작업 상태는 해당 브라우저에, 저장된 보고서와 버전 기록은 사용자가 연결한 폴더에 보관됩니다. GitHub에 소스를 올려도 이 데이터는 동기화되지 않습니다.

## 소스 구성과 검사

| 파일 | 역할 |
| --- | --- |
| `index.html` | 화면, 연구 단계 실행, 버전 관리, Word 내보내기 |
| `agent-bridge.js` | Codex와 작업 요청 및 결과 전달 |
| `document-tools.js`, `document-images.js` | 문서 편집, 그림 처리, 한글 문서 내보내기 |
| `hwpx-profile.js`, `assets/hwpx/` | 한글 문서 양식과 python-hwpx 라이선스 및 고지 |
| `assets/fonts/pretendard/` | Pretendard 글꼴과 라이선스 및 고지 |
| `tests/agent-bridge.test.cjs` | 요청과 결과 처리, 첨부파일, 취소, 수동 입력 검사 |

Node.js가 설치되어 있으면 저장소 폴더에서 아래 명령으로 에이전트 연동 테스트를 실행할 수 있습니다. 테스트는 예시 데이터를 사용하며 실제 AI 요청을 보내지 않습니다.

```powershell
node --test tests/agent-bridge.test.cjs
```

## 수정한 소스를 GitHub에 올리기

저장소를 처음 내려받은 뒤에는 같은 폴더를 계속 사용합니다. 작업을 시작하기 전 변경 사항이 없는 상태에서 `git pull --ff-only origin main`으로 최신 코드를 받습니다. 파일을 수정하고 화면을 확인한 다음, 아래 예시의 파일 이름을 실제로 변경한 파일로 바꾸세요.

```powershell
git status --short
git add -- index.html agent-bridge.js
git diff --cached --stat
git diff --cached
git commit -m "보고서 작성 화면과 작업 요청 처리 개선"
git push origin main
```

- `status`로 바뀐 파일을 찾고 `add`로 이번에 올릴 파일만 고릅니다. 새 그림이나 글꼴을 참조한다면 해당 파일도 함께 추가합니다.
- `diff --cached`로 공개할 내용을 확인합니다. 화면을 닫을 때는 `q`를 누릅니다. 잘못 고른 파일은 `git restore --staged -- 파일명`으로 목록에서만 뺄 수 있습니다.
- `commit`은 선택한 변경을 PC에 기록하고 `push`는 그 커밋을 GitHub로 전송합니다. 첫 푸시에서 로그인 창이 뜨면 저장소 쓰기 권한이 있는 계정으로 로그인합니다.
- [GitHub 저장소](https://github.com/sechs11/FBAIS)의 `main`에서 파일과 최신 커밋을 확인합니다. 기존에 배포한 사이트를 갱신하려면 해당 서비스에서 별도로 배포해야 합니다.

이 저장소는 공개되어 있습니다. API 키, 개인 보고서, 원본 첨부파일, 로컬 설정은 추가하지 마세요. 원격 변경으로 푸시가 거절되면 `git fetch origin` 후 변경 내용을 비교합니다. 공동 작업 중에는 새 브랜치에서 수정 후 Pull Request로 검토를 요청할 수 있습니다.

[GitHub 공식 푸시 안내](https://docs.github.com/ko/get-started/using-git/pushing-commits-to-a-remote-repository)
