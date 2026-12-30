/*
 * Dropdown in the style of the app. The native <select> stays in the page and keeps the value,
 * so the rest of the code can read it and listen to its change events as usual.
 */

let openDropdown = null; // { select, button, list, buttonTop, activeIndex }

/** Gives every select inside `root` its styled button and updates the shown text. */
function styleSelects(root) {
  root.querySelectorAll('select').forEach((select) => {
    const button = select.dropdownButton || createDropdownButton(select);
    const text = select.selectedOptions[0]?.textContent || '';
    const fieldLabel = button.closest('label')?.firstChild.textContent.trim();
    const name = select.getAttribute('aria-label') || fieldLabel || '';
    button.firstChild.textContent = text;
    button.setAttribute('aria-label', `${name}: ${text}`);
  });
}

function createDropdownButton(select) {
  const wrapper = document.createElement('span');
  wrapper.className = 'dropdown';

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'dropdown-button';
  button.id = `${select.id}-button`;
  button.setAttribute('role', 'combobox');
  button.setAttribute('aria-haspopup', 'listbox');
  button.setAttribute('aria-expanded', 'false');
  button.innerHTML = `<span></span>${icon('down')}`;
  button.onclick = () => {
    if (openDropdown?.button === button) closeDropdown();
    else showDropdown(select);
  };
  button.onkeydown = (event) => handleDropdownKey(event, select);

  select.replaceWith(wrapper);
  wrapper.append(button, select);
  select.classList.add('native-select');
  select.tabIndex = -1;
  select.setAttribute('aria-hidden', 'true');
  select.onfocus = () => button.focus();
  select.dropdownButton = button;
  return button;
}

function showDropdown(select) {
  closeDropdown();
  const button = select.dropdownButton;
  const list = document.createElement('ul');
  const isOnPicture = button.closest('.on-picture');
  list.className = `dropdown-list${isOnPicture ? ' on-picture' : ''}`;
  list.id = 'dropdown-list';
  list.setAttribute('role', 'listbox');
  list.innerHTML = [...select.options]
    .map(
      (option, index) => `
        <li id="dropdown-option-${index}" role="option" aria-selected="${option.selected}">
          <span>${escapeHtml(option.textContent)}</span>${icon('check')}
        </li>`,
    )
    .join('');
  document.body.append(list);
  placeDropdown(list, button);

  const optionIndex = (event) => [...list.children].indexOf(event.target.closest('li'));
  list.onpointermove = (event) => {
    if (optionIndex(event) >= 0) activateOption(optionIndex(event), false);
  };
  list.onpointerdown = (event) => event.preventDefault();
  list.onclick = (event) => {
    if (optionIndex(event) >= 0) chooseOption(optionIndex(event));
  };

  const activeIndex = Math.max(0, select.selectedIndex);
  openDropdown = { select, button, list, buttonTop: button.getBoundingClientRect().top, activeIndex };
  button.setAttribute('aria-expanded', 'true');
  button.setAttribute('aria-controls', list.id);
  activateOption(activeIndex);
}

/** Below the button if there is room, otherwise above it. */
function placeDropdown(list, button) {
  const MAX_HEIGHT = 300;
  const box = button.getBoundingClientRect();
  const width = Math.max(box.width, 150);
  const roomBelow = innerHeight - box.bottom - 14;
  const roomAbove = box.top - 14;
  const neededHeight = Math.min(list.scrollHeight + 2, MAX_HEIGHT);
  const opensBelow = roomBelow >= neededHeight || roomBelow >= roomAbove;

  list.style.width = `${width}px`;
  list.style.left = `${Math.min(box.left, innerWidth - width - 8)}px`;
  list.style.maxHeight = `${Math.min(MAX_HEIGHT, opensBelow ? roomBelow : roomAbove)}px`;
  if (opensBelow) list.style.top = `${box.bottom + 6}px`;
  else list.style.bottom = `${innerHeight - box.top + 6}px`;
}

function closeDropdown() {
  if (!openDropdown) return;
  const { list, button } = openDropdown;
  list.remove();
  button.setAttribute('aria-expanded', 'false');
  button.removeAttribute('aria-activedescendant');
  openDropdown = null;
}

function activateOption(index, scrollIntoView = true) {
  const { list, button, activeIndex } = openDropdown;
  const options = list.children;
  const nextIndex = clamp(index, 0, options.length - 1);
  options[activeIndex]?.classList.remove('active');
  options[nextIndex].classList.add('active');
  button.setAttribute('aria-activedescendant', options[nextIndex].id);
  if (scrollIntoView) options[nextIndex].scrollIntoView({ block: 'nearest' });
  openDropdown.activeIndex = nextIndex;
}

function chooseOption(index) {
  const { select } = openDropdown;
  closeDropdown();
  if (select.selectedIndex === index) return;
  select.selectedIndex = index;
  select.dispatchEvent(new Event('input', { bubbles: true }));
  select.dispatchEvent(new Event('change', { bubbles: true }));
  if (select.isConnected) styleSelects(select.closest('.dropdown'));
}

function handleDropdownKey(event, select) {
  if (!openDropdown) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      showDropdown(select);
    }
    return;
  }

  const { activeIndex } = openDropdown;
  const targetIndex = {
    ArrowDown: activeIndex + 1,
    ArrowUp: activeIndex - 1,
    Home: 0,
    End: select.options.length - 1,
  }[event.key];

  if (targetIndex !== undefined) {
    event.preventDefault();
    activateOption(targetIndex);
  } else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    chooseOption(activeIndex);
  } else if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    closeDropdown();
  } else if (event.key === 'Tab') {
    closeDropdown();
  } else if (event.key.length === 1) {
    jumpToLetter(event.key.toLowerCase());
  }
}

function jumpToLetter(letter) {
  const { select, activeIndex } = openDropdown;
  const index = [...select.options].findIndex(
    (option, optionIndex) =>
      optionIndex !== activeIndex && option.textContent.toLowerCase().startsWith(letter),
  );
  if (index >= 0) activateOption(index);
}

document.addEventListener('pointerdown', (event) => {
  if (!openDropdown) return;
  const { list, button } = openDropdown;
  if (!list.contains(event.target) && !button.contains(event.target)) closeDropdown();
});

window.addEventListener(
  'scroll',
  (event) => {
    if (!openDropdown || event.target === openDropdown.list) return;
    const movedBy = openDropdown.button.getBoundingClientRect().top - openDropdown.buttonTop;
    if (Math.abs(movedBy) > 2) closeDropdown();
  },
  true,
);

window.addEventListener('resize', closeDropdown);
