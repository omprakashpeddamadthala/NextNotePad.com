import { ToolPage } from "@/components/site/ToolPage";
import { CronHelperTool } from "@/components/devTools/toolPagePanels";
import { pageMetadata } from "@/lib/seo/site";

const PATH = "/tools/cron-helper";

export const metadata = pageMetadata(PATH);

export default function CronHelperPage() {
  return (
    <ToolPage
      path={PATH}
      heading="Cron expression helper"
      intro="Type a cron schedule and see the next five times it will run."
      tool={<CronHelperTool />}
      related={["/tools/regex-tester", "/tools/json-formatter", "/developers"]}
      faq={[
        {
          question: "Which time zone are the run times in?",
          answer:
            "Your device's time zone. Servers often run on UTC, so check the time zone of the machine that runs the job.",
        },
        {
          question: "What happens when I set both a day of the month and a weekday?",
          answer:
            "The job runs when either one matches, as in standard cron. For example, 0 0 15 * 1 runs on the 15th and also on every Monday.",
        },
        {
          question: "Is Sunday 0 or 7?",
          answer:
            "Both work. Monday is 1 and Saturday is 6.",
        },
        {
          question: "Which formats are not supported?",
          answer:
            "Expressions with a seconds field, names such as MON or JAN, shortcuts such as @daily, and special characters such as L, W and #. Those belong to particular schedulers, not to standard cron.",
        },
      ]}
    >
      <h2>The five fields</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Position</th>
            <th scope="col">Field</th>
            <th scope="col">Values</th>
          </tr>
        </thead>
        <tbody>
          <tr><td>1</td><td>Minute</td><td>0 to 59</td></tr>
          <tr><td>2</td><td>Hour</td><td>0 to 23</td></tr>
          <tr><td>3</td><td>Day of the month</td><td>1 to 31</td></tr>
          <tr><td>4</td><td>Month</td><td>1 to 12</td></tr>
          <tr><td>5</td><td>Weekday</td><td>0 to 7, where 0 and 7 are Sunday</td></tr>
        </tbody>
      </table>
      <p>
        <code>*</code> means every value, <code>1-5</code> is a range,{" "}
        <code>1,15</code> is a list, and <code>*/10</code> means every tenth value.
      </p>

      <h2>Common schedules</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Expression</th>
            <th scope="col">Runs</th>
          </tr>
        </thead>
        <tbody>
          <tr><td><code>*/5 * * * *</code></td><td>Every five minutes</td></tr>
          <tr><td><code>0 9 * * 1-5</code></td><td>At 9:00 from Monday to Friday</td></tr>
          <tr><td><code>30 2 * * *</code></td><td>Every night at 2:30</td></tr>
          <tr><td><code>0 0 1 * *</code></td><td>At midnight on the first of the month</td></tr>
        </tbody>
      </table>

      <h2>Two things that surprise people</h2>
      <p>
        <code>*/40</code> in the minute field does not mean every 40 minutes. It
        runs at minute 0 and minute 40 of each hour, because the count starts again
        every hour. And when the clocks change, a job planned for the skipped hour
        may not run that day. Schedule important jobs outside that hour, or use UTC.
      </p>
    </ToolPage>
  );
}
