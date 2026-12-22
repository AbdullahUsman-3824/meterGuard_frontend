import React from "react";
import { LineChart } from "react-native-chart-kit";

type LineChartProps = React.ComponentProps<typeof LineChart>;
type ElementProps = Record<string, unknown>;

/**
 * react-native-chart-kit's LineChart, fixed so it renders cleanly on both
 * web and phones. Same library, same version, same drawing; we only clean
 * up two things it passes to react-native-svg:
 *
 * 1. Dots: the library gives every dot an onPressIn/onClick handler and adds
 *    an invisible 14px "touch" circle beside it, even when no
 *    onDataPointClick is passed. On web those become unknown props on
 *    <circle> ("Unknown event handler property `onPressIn`"). This app
 *    never handles taps on data points, so we drop them.
 *
 * 2. Axis labels: the library sets `rotation` and `origin` on every label.
 *    On web, react-native-svg turns `origin` into a `transform-origin`
 *    attribute, which React rejects ("Invalid DOM property
 *    `transform-origin`"). We replace the pair with an SVG transform string,
 *    `rotate(angle x y)`, which rotates around the same point and works the
 *    same on web and phones.
 */
export class PatchedLineChart extends LineChart {
  constructor(props: LineChartProps) {
    super(props);

    const drawDots = this.renderDots;
    this.renderDots = (config) => drawDots(config).flatMap(removeTapHandling);

    const drawHorizontalLabels = this.renderHorizontalLabels;
    this.renderHorizontalLabels = (config) =>
      drawHorizontalLabels(config).map(rotateWithTransform);

    const drawVerticalLabels = this.renderVerticalLabels;
    this.renderVerticalLabels = (config) =>
      drawVerticalLabels(config).map(rotateWithTransform);
  }
}

function removeTapHandling(node: React.ReactNode): React.ReactNode[] {
  if (!React.isValidElement(node)) return [node];
  // The library keys its invisible tap targets "dot-touch-<dataset>-<index>".
  if (String(node.key).startsWith("dot-touch-")) return [];
  // Rebuild the dot without the handler props. They must be removed, not set
  // to undefined: React still warns about the prop name "onPressIn" on a DOM
  // element even when its value is undefined.
  const element = node as React.ReactElement<ElementProps>;
  const { onPressIn: _onPressIn, onClick: _onClick, ...props } = element.props;
  return [React.createElement(element.type, { ...props, key: element.key })];
}

function rotateWithTransform(label: React.JSX.Element): React.JSX.Element {
  const element = label as React.ReactElement<ElementProps>;
  const { rotation, origin, ...props } = element.props;
  const angle = Number(rotation) || 0;
  if (angle !== 0) {
    // The library passes origin as "x, y".
    const [x, y] = String(origin ?? "0, 0").split(",").map(Number);
    props.transform = `rotate(${angle} ${x || 0} ${y || 0})`;
  }
  return React.createElement(element.type, { ...props, key: element.key });
}
