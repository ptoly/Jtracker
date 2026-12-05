import type { Meta, StoryObj } from '@storybook/react-vite';
import { useRef } from 'react';
import { expect, fn, waitFor } from 'storybook/test';
import { createStoryApplications } from '../../storage/storyApplications';
import { ApplicationForm, type ApplicationFormHandle } from './ApplicationForm';

/** Fixed so the default date and match ages don't drift from day to day. */
const STORY_TODAY = new Date(2026, 9, 10);

const sampleApplications = createStoryApplications(STORY_TODAY).map((app, index) => ({
  ...app,
  id: `story-${index + 1}`,
}));

const meta = {
  title: 'ApplicationForm',
  component: ApplicationForm,
  args: {
    applications: [
      ...sampleApplications,
      // A second Copperwick application, entered with a suffix.
      {
        id: 'story-copperwick-2',
        dateApplied: '2026-03-02',
        company: 'Copperwick Labs, Inc.',
        position: 'Frontend Engineer',
        status: 'Rejected',
        modifiedDate: '2026-03-20',
      },
    ],
    today: STORY_TODAY,
    onAdd: fn(async () => {}),
    onManagePositions: fn(),
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 840 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ApplicationForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ValidationErrors: Story = {
  name: 'Validation errors',
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Add Application' }));
    const company = canvas.getByRole('textbox', { name: 'Company/Search' });
    await expect(company).toBeRequired();
    await expect(company).toHaveAttribute('aria-invalid', 'true');
    await expect(company).toHaveAccessibleDescription('Enter a company.');
    await expect(company).toHaveFocus();
    await expect(args.onAdd).not.toHaveBeenCalled();
  },
};

export const AppliedBefore: Story = {
  name: 'Applied before',
  play: async ({ canvas, canvasElement, userEvent }) => {
    const company = canvas.getByRole('textbox', { name: 'Company/Search' });
    // Case, spaces and the LLC suffix don't matter.
    await userEvent.type(company, '  copperwick LABS llc');
    await expect(await canvas.findByText('Applied to Copperwick Labs before:')).toBeVisible();
    const items = canvas.getAllByRole('listitem');
    await expect(items).toHaveLength(2);
    // Newest first. Age: to today while Applied; to Date Modified once it changed.
    await expect(items[0]).toHaveTextContent(
      /^Senior React Developer.*September 28, 2026.*Applied.*12 days$/,
    );
    await expect(items[1]).toHaveTextContent(
      /^Frontend Engineer.*March 2, 2026.*Rejected.*18 days$/,
    );
    await expect(canvasElement.querySelector('[aria-live="polite"]')).toHaveTextContent(
      'Applied to Copperwick Labs before: 2 applications',
    );
  },
};

export const PartialMatch: Story = {
  name: 'Partial match (several companies)',
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Company/Search' }), 'lab');
    await expect(await canvas.findByText('Applied to Copperwick Labs before:')).toBeVisible();
    await expect(canvas.getByText('Applied to Yarrow Point Labs before:')).toBeVisible();
    await expect(canvas.getByText('Applied to Kestrel Harbor Labs before:')).toBeVisible();
  },
};

export const NoMatches: Story = {
  name: 'No matches',
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText('No applications found')).toBeVisible();
    const company = canvas.getByRole('textbox', { name: 'Company/Search' });
    await userEvent.type(company, 'Zzyzx Works');
    await expect(await canvas.findByText('No matches')).toBeVisible();
    await expect(canvas.getByText('You haven’t applied to “Zzyzx Works” before.')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Clear company' }));
    await expect(company).toHaveValue('');
    await expect(canvas.getByText('No applications found')).toBeVisible();
  },
};

export const ClearCompany: Story = {
  name: 'Clear the company',
  play: async ({ canvas, userEvent }) => {
    const company = canvas.getByRole('textbox', { name: 'Company/Search' });
    await userEvent.type(company, 'Ninefold');
    await canvas.findByText('Applied to Ninefold Robotics before:');
    await userEvent.click(canvas.getByRole('button', { name: 'Clear company' }));
    await expect(company).toHaveValue('');
    await expect(company).toHaveFocus();
    await expect(canvas.queryByText(/Applied to .+ before:/)).toBeNull();
    await expect(canvas.queryByRole('button', { name: 'Clear company' })).toBeNull();
  },
};

export const AddNote: Story = {
  name: 'Add a note',
  play: async ({ canvas, userEvent }) => {
    const date = canvas.getByLabelText('Date Applied');
    await expect(date).toHaveValue('2026-10-10');
    await expect(date).toHaveAccessibleDescription('Defaults to today');
    await userEvent.click(canvas.getByRole('button', { name: 'Add Note' }));
    await waitFor(() =>
      expect(canvas.getByRole('textbox', { name: 'Note (optional)' })).toHaveFocus(),
    );
  },
};

/** What the table's "Add application for …" does: fills Company and moves on to Position. */
export const FillFromSearch: Story = {
  name: 'Filled from a table search',
  render: function Render(args) {
    const ref = useRef<ApplicationFormHandle>(null);
    return (
      <>
        <p>
          <button
            type="button"
            className="btn"
            onClick={() => ref.current?.prefill({ company: 'Acme Robotics' })}
          >
            Add application for “Acme Robotics”
          </button>
        </p>
        <ApplicationForm {...args} ref={ref} />
      </>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Add application for/ }));
    await expect(canvas.getByRole('textbox', { name: 'Company/Search' })).toHaveValue(
      'Acme Robotics',
    );
    await expect(canvas.getByRole('combobox', { name: 'Position' })).toHaveFocus();
  },
};

/** A search that named a known position fills Position and moves on to Company. */
export const FillPositionFromSearch: Story = {
  name: 'Position filled from a table search',
  render: function Render(args) {
    const ref = useRef<ApplicationFormHandle>(null);
    return (
      <>
        <p>
          <button
            type="button"
            className="btn"
            onClick={() => ref.current?.prefill({ position: 'Frontend Developer' })}
          >
            Add a “Frontend Developer” application
          </button>
        </p>
        <ApplicationForm {...args} ref={ref} />
      </>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /^Add a / }));
    await expect(canvas.getByRole('combobox', { name: 'Position' })).toHaveValue(
      'Frontend Developer',
    );
    await expect(canvas.getByRole('textbox', { name: 'Company/Search' })).toHaveFocus();
  },
};

/** A clicked suggestion stays in Position: after leaving the field, and after reopening the list. */
export const PickPositionByClick: Story = {
  name: 'Position picked with a click',
  play: async ({ canvas, userEvent }) => {
    const position = canvas.getByRole('combobox', { name: 'Position' });
    await userEvent.click(canvas.getByRole('button', { name: 'Show positions' }));
    const option = (await canvas.findAllByRole('option'))[0];
    if (!option) throw new Error('no suggestions');
    const name = option.textContent ?? '';
    await userEvent.click(option);
    await expect(position).toHaveValue(name);
    await userEvent.tab();
    await expect(position).toHaveValue(name);
    await userEvent.click(canvas.getByRole('button', { name: 'Show positions' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Show positions' }));
    await expect(position).toHaveValue(name);
  },
};

/** "Manage positions…" is the last item in Position's list; it leaves the text as typed. */
export const ManagePositions: Story = {
  name: 'Manage positions (from the list)',
  play: async ({ canvas, userEvent, args }) => {
    const position = canvas.getByRole('combobox', { name: 'Position' });
    await userEvent.type(position, 'Zzz');
    // Typing matches nothing, but the action is still there.
    await userEvent.click(await canvas.findByRole('option', { name: 'Manage positions…' }));
    await expect(args.onManagePositions).toHaveBeenCalledTimes(1);
    await expect(position).toHaveValue('Zzz');

    // From the keyboard: ↑ from the field reaches the last item.
    await userEvent.clear(position);
    await userEvent.keyboard('{ArrowUp}');
    await expect(canvas.getByRole('option', { name: 'Manage positions…' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await userEvent.keyboard('{Enter}');
    await expect(args.onManagePositions).toHaveBeenCalledTimes(2);
    await expect(position).toHaveValue('');
  },
};

/** Skipped adds the role with the Skipped status, then turns itself off for the next one. */
export const AddSkipped: Story = {
  name: 'Add a skipped role',
  play: async ({ canvas, userEvent, args }) => {
    const skipped = canvas.getByRole('checkbox', { name: 'Skipped' });
    await expect(skipped).not.toBeChecked();
    await userEvent.type(canvas.getByRole('textbox', { name: 'Company/Search' }), 'Quillmere');
    await userEvent.type(canvas.getByRole('combobox', { name: 'Position' }), 'Product Designer');
    await userEvent.click(skipped);
    await userEvent.click(canvas.getByRole('button', { name: 'Add Application' }));
    await expect(args.onAdd).toHaveBeenCalledWith(
      expect.objectContaining({ company: 'Quillmere', status: 'Skipped' }),
    );
    await waitFor(() => expect(skipped).not.toBeChecked());
    await expect(await canvas.findByText('Added Quillmere as skipped')).toBeInTheDocument();
  },
};

/** A company whose only earlier role was skipped says so. */
export const SkippedBefore: Story = {
  name: 'Skipped before',
  args: {
    applications: [
      {
        id: 'story-skipped',
        dateApplied: '2026-10-06',
        company: 'Thornbury Analytics',
        position: 'Data Visualization Engineer',
        status: 'Skipped',
      },
    ],
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Company/Search' }), 'Thornbury');
    await expect(await canvas.findByText('Skipped Thornbury Analytics before:')).toBeVisible();
    await expect(canvas.getByRole('listitem')).toHaveTextContent(
      /^Data Visualization Engineer.*October 6, 2026.*Skipped.*4 days$/,
    );
    await expect(canvasElement.querySelector('[aria-live="polite"]')).toHaveTextContent(
      'Skipped Thornbury Analytics before: 1 role',
    );
  },
};

export const EmptyPositionList: Story = {
  name: 'Empty position list',
  args: { applications: [] },
};
