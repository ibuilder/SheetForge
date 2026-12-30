/**
 * The project chrome: the frame around the drawing engine.
 *
 * The engine brings its own toolbar, panels and markup list. What it does not have — because it is
 * a library and has no opinion about where documents come from — is a project. This module is that
 * shell: which project is open, which drawings are in it, which one is on screen, whether the work
 * is saved, and one status line that says what just happened.
 *
 * ## Why so few buttons
 *
 * An earlier version put five equal-weight buttons up here, four of which were project bookkeeping.
 * That is backwards. Opening a drawing and getting the result back out are what somebody came to
 * do; the rest is housekeeping they need occasionally. So the header is three controls — **Open
 * PDF**, **Export**, **Project** — and the last two are menus with words in them.
 *
 * The export menu is built from the engine's own action registry rather than a hand-written list,
 * so an exporter added to the engine appears here without anyone remembering to add it. The engine
 * also offers these as icons in its toolbar, but a glyph among fifty others is discoverable by
 * nobody, which is why they are named here.
 *
 * Built with plain DOM rather than a framework. One screen, perhaps thirty interactive elements; a
 * framework would add a dependency, a build step and a render model to a surface smaller than the
 * engine's own toolbar.
 *
 * Keyboard access is not decoration — a reviewer works a set with one hand on the keyboard. Every
 * control is a real `<button>`, menus follow the usual arrow/Escape/Home/End conventions, the
 * drawing list is a single tab stop with arrow-key navigation, and the status line is a live region.
 */

import type { AppInfo, ProjectSummary, RecentProject, RevisionSummary } from "./bridge";

/** One entry in a menu. */
export interface MenuItem {
  id: string;
  label: string;
  /** Greyed out with a reason, rather than hidden — a menu that changes shape is hard to learn. */
  enabled: boolean;
  /** Why it is unavailable, shown on hover. */
  reason?: string;
  /** Starts a visual group above this item. */
  separatorBefore?: boolean;
}

/** What `main` needs from the chrome once it is mounted. */
/**
 * One entry in a drawing's own table of contents.
 *
 * A construction set exported from Revit or Bluebeam usually carries an outline: disciplines at
 * the top, sheets under them. The engine parses it and, until now, this application threw it away
 * — leaving a reviewer to scroll a flat list of two hundred sheets looking for the mechanical
 * drawings, on a set that already knew where they were.
 */
export interface OutlineEntry {
  title: string;
  /** Nesting level, 0 for a top-level entry. */
  depth: number;
  /** Where it points, when the PDF resolved the destination. Entries without one are headings. */
  page?: number;
}

/**
 * One line of the running takeoff: everything measured under one cost code, in one unit.
 *
 * The unit is part of the line's identity rather than a display detail. A length and an area
 * measured under the same code are two lines, and adding them would produce nonsense that looked
 * exactly like a total.
 */
export interface TakeoffLine {
  code: string | null;
  unit: string;
  value: number;
}

/**
 * What the running takeoff leaves out, and why.
 *
 * Carried alongside the totals rather than folded into them. A measurement with no scale is not a
 * measurement of nothing, and counting it as zero makes a line look small rather than incomplete.
 */
export interface TakeoffExclusions {
  underived: number;
  unconfirmed: number;
}

/**
 * One row of the register as the chrome shows it.
 *
 * `confirmed` is carried separately from the values because the difference has to be visible: a
 * number a person typed and one a machine read off a scanned title block must not look alike.
 */
export interface RegisterRow {
  page: number;
  number?: string;
  title?: string;
  revision?: string;
  confirmed: boolean;
}

export interface Chrome {
  /** Where the drawing engine mounts. */
  readonly stage: HTMLElement;
  /** Who markups are attributed to. */
  readonly actor: string;
  setProject(project: ProjectSummary): void;
  setRevisions(revisions: RevisionSummary[]): void;
  setActiveRevision(revision: RevisionSummary): void;
  /** Remove the "no drawing open" placeholder before the viewer mounts. */
  clearEmptyState(): void;
  setStatus(message: string): void;
  /**
   * The open drawing's own table of contents, or an empty list to hide it.
   *
   * Called on every document change, including with `[]`, because a set that has one and a set
   * that does not must not leave each other's contents on screen.
   */
  setOutline(entries: readonly OutlineEntry[]): void;
  /**
   * The running takeoff for the open drawing, or an empty list to hide the panel.
   *
   * `excluded` is not decoration. A total that quietly dropped the measurements taken at a scale
   * nobody confirmed is a total somebody prices as complete — and the number left on screen looks
   * perfectly reasonable, which is precisely why the omission has to be said in words beside it.
   */
  setTakeoff(lines: readonly TakeoffLine[], excluded: TakeoffExclusions): void;
  /**
   * The sheet register for the open drawing, or an empty list to hide it.
   *
   * `filter` names the revision the list has been narrowed to, so the panel can say what it is
   * showing rather than silently displaying a subset.
   */
  setRegister(rows: readonly RegisterRow[], filter?: string): void;
  /** Show whether work is saved, being saved, or failed to save. */
  setSaveState(state: "saved" | "saving" | "error", detail?: string): void;
  askForProjectName(): string | undefined;
  /**
   * Ask for the status a drawing is being issued under.
   *
   * Offered rather than assumed, and with the common answer already filled in: a reviewer
   * exporting a marked-up sheet is overwhelmingly not issuing it for construction, and the one
   * time they are, they should have to type it.
   */
  askForIssueStatus(): string | undefined;
  /** Ask which pages to take, showing how many there are to choose from. */
  askForPages(pageCount: number): string | undefined;
  /**
   * Ask which of the other drawings to compare against.
   *
   * Returns the index into the list it was given, or `undefined` if the reviewer changed their
   * mind or typed something that is not one of the choices.
   */
  askWhichDrawing(names: readonly string[]): number | undefined;
}

/**
 * What the chrome needs from `main`.
 *
 * Declared as properties holding functions rather than as methods, because the chrome detaches
 * them and hands them to `addEventListener`. A method shorthand would carry an implicit `this`
 * that is wrong the moment it is separated from the object.
 */
export interface ChromeHandlers {
  info: AppInfo | undefined;
  onOpenPdf: () => void;
  /** Open the tutorial drawing that ships with the application. */
  onTutorial: () => void;
  onCreateProject: () => void;
  onOpenProject: () => void;
  onImport: () => void;
  onSelectRevision: (revision: RevisionSummary) => void;
  /** Jump to a page named by the drawing's own outline. */
  onSelectOutline: (page: number) => void;
  /** Reopen a project by the handle the host gave it. */
  onSelectRecent: (id: string) => void;
  /** Take pages out of the open drawing into a new one. */
  onExtractPages: () => void;
  /** Jump to a page named by the register. */
  onSelectSheet: (page: number) => void;
  /** Narrow the register to one printed revision, or clear the filter. */
  onFilterRevision: (revision: string | undefined) => void;
  /** Compare the quantities on this drawing with those on another. */
  onCompareQuantities: () => void;
  /**
   * The projects opened lately, read when the menu opens rather than held.
   *
   * The same shape as {@link exportItems}: asking at the moment of use means the list cannot go
   * stale, and a project deleted in Explorer while the application was open shows as unavailable
   * rather than as a menu entry that fails.
   */
  recentProjects: () => readonly RecentProject[];
  onVerify: () => void;
  onDiagnostics: () => void;
  /** Ask for an update now, or install the one already found. */
  onCheckForUpdates: () => void;
  /** Turn checking on start on or off. ADR-0007 grants the check on condition it can be. */
  onToggleUpdateChecks: () => void;
  /** Whether checking on start is on, for the menu's label. */
  automaticUpdateChecks: () => boolean;
  /** A newer version an earlier check found, so the menu can offer it by name. */
  availableUpdate: () => string | undefined;
  /**
   * The export and import actions the engine currently offers, read when the menu opens so that
   * "enabled" reflects the document actually on screen rather than the one that was there when the
   * chrome was built.
   */
  exportItems: () => MenuItem[];
  onExport: (id: string) => void;
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Record<string, string> = {},
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(
  label: string,
  onClick: () => void,
  hint: string,
  primary = false,
): HTMLButtonElement {
  const node = element(
    "button",
    { type: "button", class: primary ? "sf-action sf-action--primary" : "sf-action", title: hint },
    label,
  );
  node.addEventListener("click", onClick);
  return node;
}

/**
 * A dropdown menu.
 *
 * Hand-rolled rather than a `<select>` or a library: a `<select>` cannot carry disabled items with
 * explanations or separators, and this is about sixty lines. `items()` is called on open rather
 * than at build time, because whether "Export marked-up PDF" is available depends on whether there
 * is anything to export *now*.
 */
function menu(
  label: string,
  hint: string,
  items: () => MenuItem[],
  onChoose: (id: string) => void,
): HTMLElement {
  const wrap = element("div", { class: "sf-menu" });
  const trigger = element(
    "button",
    {
      type: "button",
      class: "sf-action sf-menu-trigger",
      title: hint,
      "aria-haspopup": "menu",
      "aria-expanded": "false",
    },
    label,
  );
  const list = element("div", { class: "sf-menu-list", role: "menu", hidden: "" });
  wrap.append(trigger, list);

  let entries: HTMLButtonElement[] = [];

  const close = (returnFocus = false): void => {
    list.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    if (returnFocus) trigger.focus();
  };

  const open = (): void => {
    list.replaceChildren();
    entries = [];
    const current = items();
    if (current.length === 0) {
      list.append(element("p", { class: "sf-menu-empty" }, "Open a drawing first."));
    }
    for (const item of current) {
      if (item.separatorBefore) list.append(element("hr", { class: "sf-menu-sep" }));
      const entry = element(
        "button",
        {
          type: "button",
          class: "sf-menu-item",
          role: "menuitem",
          ...(item.enabled ? {} : { disabled: "", title: item.reason ?? "Not available yet" }),
        },
        item.label,
      );
      if (item.enabled) {
        entry.addEventListener("click", () => {
          close();
          onChoose(item.id);
        });
        entries.push(entry);
      }
      list.append(entry);
    }
    list.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    entries[0]?.focus();
  };

  trigger.addEventListener("click", () => (list.hidden ? open() : close()));

  wrap.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !list.hidden) {
      event.preventDefault();
      close(true);
      return;
    }
    if (list.hidden) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        open();
      }
      return;
    }
    const index = entries.indexOf(document.activeElement as HTMLButtonElement);
    const move: Record<string, number> = {
      ArrowDown: index + 1,
      ArrowUp: index - 1,
      Home: 0,
      End: entries.length - 1,
    };
    const next = move[event.key];
    if (next !== undefined && entries.length > 0) {
      event.preventDefault();
      entries[Math.min(Math.max(next, 0), entries.length - 1)]?.focus();
    }
  });

  // Clicking elsewhere or tabbing out dismisses it — the behaviour every menu has, and whose
  // absence is immediately noticeable.
  document.addEventListener("click", (event) => {
    if (!list.hidden && !wrap.contains(event.target as Node)) close();
  });
  wrap.addEventListener("focusout", (event) => {
    if (!wrap.contains(event.relatedTarget as Node)) close();
  });

  return wrap;
}

/**
 * Ask which printed revision to narrow the register to.
 *
 * A native prompt, for the same reason the others are: it is asking for one short string, and a
 * custom modal would need its own focus trap and screen-reader semantics to be as good as the one
 * the platform ships.
 */
function askForRevision(): string | undefined {
  const revision = window.prompt("Show sheets at which revision? For example: C");
  return revision?.trim() ? revision.trim() : undefined;
}

/** Build the chrome into `root` and return the handle to drive it. */
export function mountChrome(root: HTMLElement, handlers: ChromeHandlers): Chrome {
  root.replaceChildren();
  root.classList.add("sf-root");

  const header = element("header", { class: "sf-header" });
  const title = element("h1", { class: "sf-title" }, "SheetForge");
  const projectName = element("span", { class: "sf-project", "data-project": "" }, "No project open");

  const actions = element("div", { class: "sf-actions", role: "toolbar", "aria-label": "Project" });
  actions.append(
    button(
      "Open PDF…",
      handlers.onOpenPdf,
      "Open a drawing. A project is created for it automatically",
      true,
    ),
    menu(
      "Export ▾",
      "Get the markups, the takeoff or the marked-up drawing back out",
      handlers.exportItems,
      handlers.onExport,
    ),
    menu(
      "Project ▾",
      "Add drawings, switch project, or check this one",
      () => [
        { id: "import", label: "Add drawings…", enabled: true },
        // Produces a new drawing rather than changing this one, which is why it sits with the
        // other acts that add something to the project.
        { id: "extract", label: "Extract pages to a new drawing…", enabled: true },
        { id: "revision", label: "Find sheets at a revision…", enabled: true },
        { id: "compare", label: "Compare quantities with…", enabled: true },
        { id: "open", label: "Open project…", enabled: true, separatorBefore: true },
        { id: "new", label: "New project…", enabled: true },
        // Newest first, and never more than the host keeps. A project that has moved is listed
        // and disabled rather than hidden: somebody who cannot find their job wants to be told it
        // has moved, not left wondering whether they imagined it.
        ...(handlers.recentProjects() ?? []).map((project, index) => ({
          id: `recent:${project.id}`,
          label: project.available
            ? `${project.name}`
            : `${project.name} — not where it was`,
          enabled: project.available,
          reason: "This project has moved. Open it again from its new location",
          separatorBefore: index === 0,
        })),
        { id: "verify", label: "Check integrity", enabled: true, separatorBefore: true },
        { id: "diagnostics", label: "Save diagnostic report…", enabled: true },
        // Named for what it will do. Once a check has found a version, the item says so outright:
        // the status line that announced it will have been overwritten long before somebody goes
        // looking.
        {
          id: "updates",
          label: handlers.availableUpdate()
            ? `Install SheetForge ${handlers.availableUpdate()}…`
            : "Check for updates…",
          enabled: true,
          separatorBefore: true,
        },
        {
          id: "updates-auto",
          label: handlers.automaticUpdateChecks()
            ? "Stop checking for updates on start"
            : "Check for updates on start",
          enabled: true,
        },
        // Findable again after the first run. Somebody who wants to try a tool without risking a
        // live drawing should not have to reinstall to get the practice sheet back.
        { id: "tutorial", label: "Open the tutorial sheet", enabled: true, separatorBefore: true },
      ],
      (id) => {
        if (id.startsWith("recent:")) handlers.onSelectRecent(id.slice("recent:".length));
        else if (id === "import") handlers.onImport();
        else if (id === "extract") handlers.onExtractPages();
        else if (id === "revision") handlers.onFilterRevision(askForRevision());
        else if (id === "compare") handlers.onCompareQuantities();
        else if (id === "open") handlers.onOpenProject();
        else if (id === "new") handlers.onCreateProject();
        else if (id === "verify") handlers.onVerify();
        else if (id === "tutorial") handlers.onTutorial();
        else if (id === "updates") handlers.onCheckForUpdates();
        else if (id === "updates-auto") handlers.onToggleUpdateChecks();
        else handlers.onDiagnostics();
      },
    ),
  );
  header.append(title, projectName, actions);

  const sidebar = element("nav", { class: "sf-sidebar", "aria-label": "Drawings" });
  const sheetsHeading = element("h2", { class: "sf-sidebar-heading", id: "sf-sheets-heading" }, "Drawings");
  // One tab stop for the whole list, arrow keys within it — the pattern a long sheet index needs,
  // and the one the engine's own lists use, so the two behave alike.
  const list = element("ul", { class: "sf-sheets", "aria-labelledby": "sf-sheets-heading" });
  // The empty message lives outside the list, not inside it. A `listbox` whose only child is a
  // presentational element is an accessibility error — `aria-required-children` — and a screen
  // reader announces a list of options containing nothing selectable. Found by the axe suite.
  const sheetsEmpty = element("p", { class: "sf-sheets-empty" }, "No drawings yet.");
  sidebar.append(sheetsHeading, list, sheetsEmpty);

  // The sheet register, above the drawing's own contents: it is the more useful of the two and
  // the one a reviewer navigates by. Hidden entirely when the open drawing has no register, which
  // is every single-sheet PDF.
  const registerSection = element("section", { class: "sf-register", hidden: "" });
  const registerHeading = element(
    "h2",
    { class: "sf-sidebar-heading", id: "sf-register-heading" },
    "Sheets",
  );
  const registerFilter = element("button", {
    type: "button",
    class: "sf-register-filter",
    hidden: "",
  });
  const registerList = element("ul", {
    class: "sf-register-list",
    "aria-labelledby": "sf-register-heading",
  });
  registerSection.append(registerHeading, registerFilter, registerList);
  sidebar.append(registerSection);

  // The running takeoff, under the register. Hidden until something has actually been measured,
  // because an empty "Takeoff" heading on every drawing is furniture that says nothing.
  //
  // A table rather than a list: this is the one panel whose contents a reader compares down a
  // column, and a screen reader announcing "row, cost code 03 30 00, unit m2, total 128.5" is the
  // whole point of the element.
  const takeoffSection = element("section", { class: "sf-takeoff", hidden: "" });
  const takeoffHeading = element(
    "h2",
    { class: "sf-sidebar-heading", id: "sf-takeoff-heading" },
    "Takeoff",
  );
  const takeoffTable = element("table", {
    class: "sf-takeoff-table",
    "aria-labelledby": "sf-takeoff-heading",
  });
  const takeoffBody = element("tbody");
  const takeoffHead = element("thead");
  const takeoffHeadRow = element("tr");
  takeoffHeadRow.append(
    element("th", { scope: "col" }, "Cost code"),
    element("th", { scope: "col" }, "Unit"),
    element("th", { scope: "col", class: "sf-takeoff-number" }, "Total"),
  );
  takeoffHead.append(takeoffHeadRow);
  takeoffTable.append(takeoffHead, takeoffBody);
  const takeoffExcluded = element("p", { class: "sf-takeoff-excluded", hidden: "" });
  takeoffSection.append(takeoffHeading, takeoffTable, takeoffExcluded);
  sidebar.append(takeoffSection);

  // The drawing's own contents, below the drawings. Hidden entirely when the open document has no
  // outline, which is most single-sheet PDFs: an empty heading is furniture that says nothing.
  const outlineSection = element("section", { class: "sf-outline", hidden: "" });
  const outlineHeading = element(
    "h2",
    { class: "sf-sidebar-heading", id: "sf-outline-heading" },
    "In this drawing",
  );
  const outlineList = element("ul", {
    class: "sf-outline-list",
    "aria-labelledby": "sf-outline-heading",
  });
  outlineSection.append(outlineHeading, outlineList);
  sidebar.append(outlineSection);

  const stage = element("main", { class: "sf-stage", "aria-label": "Drawing" });

  const empty = element("div", { class: "sf-empty" });
  empty.append(
    element("p", { class: "sf-empty-title" }, "No drawing open"),
    element(
      "p",
      { class: "sf-empty-hint" },
      "Open a PDF — or drop one on this window — to start reviewing. SheetForge keeps your markups, scales and measurements in a project folder it creates alongside it.",
    ),
  );
  const emptyAction = element(
    "button",
    { type: "button", class: "sf-action sf-action--primary" },
    "Open PDF…",
  );
  emptyAction.addEventListener("click", handlers.onOpenPdf);

  // The second way out of an empty screen, for the reviewer who has not got a drawing to hand.
  // Offering only "Open PDF…" makes trying the tool conditional on already having something to
  // try it on, which is a poor bargain for somebody deciding whether to bother.
  const tutorialAction = element(
    "button",
    { type: "button", class: "sf-action sf-action--quiet" },
    "Try the tutorial sheet",
  );
  tutorialAction.addEventListener("click", handlers.onTutorial);

  const emptyActions = element("div", { class: "sf-empty-actions" });
  emptyActions.append(emptyAction, tutorialAction);
  empty.append(emptyActions);
  stage.append(empty);

  const status = element("p", {
    class: "sf-status",
    "data-status": "",
    role: "status",
    "aria-live": "polite",
  });

  // Saved state gets its own element rather than being folded into the status line, because the
  // status line is transient — it says what just happened — and this has to be true continuously.
  // It is text, not a coloured dot: "Saved" is legible to somebody who cannot tell green from
  // amber, and it is what an anxious user is actually looking for.
  const saveState = element("span", { class: "sf-save", "aria-live": "polite" }, "");

  const statusBar = element("div", { class: "sf-statusbar" });
  statusBar.append(status, saveState);

  const body = element("div", { class: "sf-body" });
  body.append(sidebar, stage);
  root.append(header, body, statusBar);

  let revisions: RevisionSummary[] = [];
  let activeId: string | undefined;
  let focusIndex = 0;

  function renderList(): void {
    list.replaceChildren();

    // An empty list is not a listbox: there is nothing to choose and nothing to arrow through, so
    // taking a tab stop for it would strand a keyboard user on an empty control.
    if (revisions.length === 0) {
      list.removeAttribute("role");
      list.removeAttribute("tabindex");
      list.removeAttribute("aria-activedescendant");
      sheetsEmpty.hidden = false;
      return;
    }
    list.setAttribute("role", "listbox");
    list.setAttribute("tabindex", "0");
    sheetsEmpty.hidden = true;
    revisions.forEach((revision, index) => {
      const selected = revision.id === activeId;
      const item = element("li", {
        class: selected ? "sf-sheet sf-sheet--active" : "sf-sheet",
        role: "option",
        id: `sf-sheet-${revision.id}`,
        "aria-selected": selected ? "true" : "false",
      });
      const label = revision.revisionLabel ? `${revision.name} · rev ${revision.revisionLabel}` : revision.name;
      item.append(element("span", { class: "sf-sheet-name" }, label));
      item.append(
        element(
          "span",
          { class: "sf-sheet-meta" },
          `${revision.pageCount} page${revision.pageCount === 1 ? "" : "s"} · ${revision.shortHash}`,
        ),
      );
      item.addEventListener("click", () => {
        focusIndex = index;
        handlers.onSelectRevision(revision);
      });
      list.append(item);
    });
    const focused = revisions[focusIndex];
    if (focused) list.setAttribute("aria-activedescendant", `sf-sheet-${focused.id}`);
  }

  list.addEventListener("keydown", (event) => {
    if (revisions.length === 0) return;
    const keys: Record<string, number> = {
      ArrowDown: focusIndex + 1,
      ArrowUp: focusIndex - 1,
      Home: 0,
      End: revisions.length - 1,
    };
    const next = keys[event.key];
    if (next !== undefined) {
      event.preventDefault();
      focusIndex = Math.min(Math.max(next, 0), revisions.length - 1);
      renderList();
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const revision = revisions[focusIndex];
      if (revision) handlers.onSelectRevision(revision);
    }
  });

  renderList();

  return {
    stage,
    actor: handlers.info?.actor ?? "Local user",

    setProject(project) {
      projectName.textContent = project.jobNumber
        ? `${project.name} · ${project.jobNumber}`
        : project.name;
      // The document title is what the OS window list and the taskbar show; a reviewer with four
      // jobs open needs to tell them apart from the taskbar.
      document.title = `${project.name} — SheetForge`;
    },

    setRevisions(next) {
      revisions = next;
      focusIndex = 0;
      renderList();
    },

    setTakeoff(lines, excluded) {
      takeoffBody.replaceChildren();
      const nothingToSay = lines.length === 0 && excluded.underived === 0 && excluded.unconfirmed === 0;
      takeoffSection.hidden = nothingToSay;
      if (nothingToSay) return;

      for (const line of lines) {
        const row = element("tr");
        // An absent code is named rather than left blank. A blank cell reads as "nobody filled
        // this in"; these quantities genuinely carry no code, which is a different thing and one
        // somebody may want to chase.
        row.append(
          element("th", { scope: "row" }, line.code ?? "(no cost code)"),
          element("td", {}, line.unit),
          // Four places, and the trailing zeros trimmed. Rounding a takeoff for display is how a
          // total on screen stops matching the total in the exported file.
          element(
            "td",
            { class: "sf-takeoff-number" },
            String(Number(line.value.toFixed(4))),
          ),
        );
        takeoffBody.append(row);
      }

      const left = excluded.underived + excluded.unconfirmed;
      takeoffExcluded.hidden = left === 0;
      if (left > 0) {
        // Spelled out rather than shown as a badge or a colour. The reader who most needs to know
        // that three measurements are missing from this total is the one about to quote it.
        const parts: string[] = [];
        if (excluded.underived > 0) {
          parts.push(
            `${excluded.underived} on ${excluded.underived === 1 ? "a page" : "pages"} with no scale`,
          );
        }
        if (excluded.unconfirmed > 0) {
          parts.push(
            `${excluded.unconfirmed} taken at a scale nobody has confirmed`,
          );
        }
        takeoffExcluded.textContent =
          `Not counted: ${parts.join(", and ")}. ` +
          `${left === 1 ? "It is" : "They are"} left out rather than counted as zero.`;
      }
    },

    setRegister(rows, filter) {
      registerList.replaceChildren();
      registerSection.hidden = rows.length === 0 && filter === undefined;
      if (registerSection.hidden) return;

      if (filter === undefined) {
        registerFilter.hidden = true;
      } else {
        // Says what it is showing. A list silently narrowed to a subset is a list somebody will
        // read as the whole set and act on.
        registerFilter.hidden = false;
        registerFilter.textContent = `Showing revision ${filter} — show all`;
        registerFilter.onclick = () => handlers.onFilterRevision(undefined);
      }

      if (rows.length === 0) {
        registerList.append(
          element("li", { class: "sf-register-empty" }, "No sheets at that revision."),
        );
        return;
      }

      for (const row of rows) {
        const item = element("li");
        const button = element("button", { type: "button", class: "sf-register-row" });

        const label = row.number ?? `Page ${row.page}`;
        button.append(element("span", { class: "sf-register-number" }, label));
        if (row.title) {
          // The space is for software that reads the row as one string; the layout ignores it.
          button.append(" ", element("span", { class: "sf-register-title" }, row.title));
        }

        const marks = element("span", { class: "sf-register-marks" });
        if (row.revision) {
          marks.append(element("span", { class: "sf-register-rev" }, `Rev ${row.revision}`));
        }
        if (!row.confirmed) {
          // Text, not a colour or a shade. Somebody who cannot tell grey from black still has to
          // be able to see that nobody has checked this number — and it is exactly the reader who
          // most needs to know before quoting it.
          marks.append(" ", element("span", { class: "sf-register-unchecked" }, "unchecked"));
        }
        if (marks.childElementCount > 0) button.append(" ", marks);

        // The whole row announced as one thing, so a screen reader gets the sheet rather than
        // three fragments, and says outright whether it has been checked. It repeats the words on
        // the row, in the same order, before adding any: somebody using voice control says what
        // they can see, and a name that rewords it does not answer to that.
        button.setAttribute(
          "aria-label",
          `${label}${row.title ? `, ${row.title}` : ""}` +
            `${row.revision ? `, Rev ${row.revision}` : ""}` +
            `${row.confirmed ? "" : ", unchecked, not confirmed by a person"}, page ${row.page}`,
        );
        button.addEventListener("click", () => handlers.onSelectSheet(row.page));
        item.append(button);
        registerList.append(item);
      }
    },

    setOutline(entries) {
      outlineList.replaceChildren();
      outlineSection.hidden = entries.length === 0;
      if (entries.length === 0) return;

      for (const entry of entries) {
        const item = element("li");
        // Indentation is a style, so the nesting is also stated to assistive technology rather
        // than implied by a margin nobody can hear.
        item.style.setProperty("--depth", String(Math.min(entry.depth, 5)));

        if (entry.page === undefined) {
          // A heading with no destination. Not a button: pressing it could do nothing, and a
          // control that does nothing is worse than text that never claimed it would.
          item.append(element("span", { class: "sf-outline-heading" }, entry.title));
        } else {
          const page = entry.page;
          const button = element(
            "button",
            { type: "button", class: "sf-outline-link" },
            entry.title,
          );
          // The page number is announced as part of the name rather than shown beside it, so a
          // screen-reader user gets the same information a sighted one reads from the layout.
          button.setAttribute("aria-label", `${entry.title}, page ${page}`);
          button.addEventListener("click", () => handlers.onSelectOutline(page));
          item.append(button);
        }
        outlineList.append(item);
      }
    },

    setActiveRevision(revision) {
      activeId = revision.id;
      const index = revisions.findIndex((candidate) => candidate.id === revision.id);
      if (index >= 0) focusIndex = index;
      renderList();
    },

    clearEmptyState() {
      empty.remove();
    },

    setStatus(message) {
      status.textContent = message;
    },

    setSaveState(state, detail) {
      const label = {
        saved: "All changes saved",
        saving: "Saving…",
        error: "Not saved",
      }[state];
      saveState.textContent = detail ? `${label} — ${detail}` : label;
      saveState.dataset["state"] = state;
      // A failure to save is the one thing here that must interrupt rather than sit quietly in a
      // corner, because the user is about to close the window believing their work is kept.
      saveState.setAttribute("role", state === "error" ? "alert" : "status");
    },

    askForProjectName() {
      // A native prompt, deliberately. A custom modal here would need its own focus trap, its own
      // escape handling and its own screen-reader semantics to be as good as the one the platform
      // already ships, and it is asking for exactly one string.
      const name = window.prompt("Project name", "New project");
      return name?.trim() ? name.trim() : undefined;
    },

    askWhichDrawing(names) {
      // A numbered list in a prompt. Not elegant, and the honest alternative — a modal with its
      // own focus trap and screen-reader semantics — is a lot of interface for a question asked
      // once in a while. The numbering is 1-based because that is how the list reads.
      const menu = names.map((name, index) => `${index + 1}. ${name}`).join("\n");
      const answer = window.prompt(`Compare with which drawing?\n\n${menu}`, "1");
      if (answer === null) return undefined;

      const chosen = Number(answer.trim());
      if (!Number.isInteger(chosen) || chosen < 1 || chosen > names.length) return undefined;
      return chosen - 1;
    },

    askForPages(pageCount) {
      const pages = window.prompt(
        `Which pages? This drawing has ${pageCount}. Write something like 1-4, 9, 12-14.`,
        `1-${pageCount}`,
      );
      return pages?.trim() ? pages.trim() : undefined;
    },

    askForIssueStatus() {
      const status = window.prompt(
        "Stamp this export with an issue status:",
        "NOT FOR CONSTRUCTION",
      );
      return status?.trim() ? status.trim() : undefined;
    },
  };
}
