import { createReportsController } from "../reports-controller.js";

export const {
  generateUserActivityReport,
  generateSalesTrendReport,
} = createReportsController();

export default {
  generateUserActivityReport,
  generateSalesTrendReport,
};
