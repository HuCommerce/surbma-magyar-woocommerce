jQuery(document).ready(function($) {
	if (typeof surbma_hc_data != 'undefined') {
		function handlePostcodeCity(type) {
			const $postcodeField = $(`.woocommerce-page #${type}_postcode`);
			const $cityField = $(`.woocommerce-page #${type}_city`);
			
			if (!$postcodeField.length || !$cityField.length) return;

			const $checkoutForm = $postcodeField.closest('form.checkout');
			let cityFieldTouched = false;
			let processingSelection = false;

			// Leave WooCommerce's native checkout event handlers in place.
			$postcodeField.on('input.hcAutofill change.hcAutofill blur.hcAutofill', postcodeHandler);

			// Add position relative to the city field's parent element
			$cityField.parent().css('position', 'relative');
			$cityField.parent().css('display', 'block');

			// Create tooltip container
			const $tooltip = $('<div>', {
				class: 'city-tooltip',
				css: {
					display: 'none',
					position: 'absolute',
					backgroundColor: 'white',
					border: '1px solid #ddd',
					borderRadius: '4px',
					padding: '8px',
					boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
					zIndex: 1000,
					maxHeight: '200px',
					overflowY: 'auto',
					width: $cityField.outerWidth() + 'px'
				}
			}).insertAfter($cityField);

			// Style for city options
			const optionStyle = {
				padding: '4px 8px',
				cursor: 'pointer',
				borderBottom: '1px solid #eee'
			};

			// Add hover effect for options
			$('<style>')
				.text(`
					.city-tooltip .city-option:hover {
						background-color: #f5f5f5;
					}
					.city-tooltip .city-option:last-child {
						border-bottom: none;
					}
				`)
				.appendTo('head');

			// If city is manually added, don't change it
			$cityField.on('input.hcAutofill change.hcAutofill', function() {
				cityFieldTouched = true;
			});

			// Close tooltip when clicking outside or focusing on another field
			$(document).on('click focusin', function(e) {
				if (!$(e.target).closest('.city-tooltip').length && !$(e.target).is($cityField)) {
					$tooltip.hide();
				}
			});

			// Handler function for postcode field
			function postcodeHandler() {
				if (processingSelection) return;

				const postcode = $postcodeField.val();
				const cities = surbma_hc_data[postcode];
				const currentCity = $cityField.val();

				if (postcode.length !== 4 || !cities || (currentCity !== '' && cityFieldTouched)) {
					$tooltip.hide();
					return;
				}

				if (cities.length === 1) {
					$tooltip.hide();
					setCity(cities[0]);
				} else {
					if (!cities.includes(currentCity)) {
						$cityField.val('');
					}
					updateCityValidation();
					updateTooltip(cities);
				}
			}

			function setCity(city) {
				const changed = $cityField.val() !== city;
				if (changed) {
					$cityField.val(city);
				}
				updateCityValidation();

				if (changed && $checkoutForm.length) {
					// Let WooCommerce clear its own queued update and recalculate once.
					$checkoutForm.trigger('update');
				}
			}

			// Function to update tooltip with city options
			function updateTooltip(cities) {
				$tooltip.empty();
				
				// Add a header
				$('<div>', {
					text: 'Település választása:',
					css: {
						fontWeight: 'bold',
						marginBottom: '8px',
						padding: '0 8px'
					}
				}).appendTo($tooltip);

				// Add city options with enhanced click handler
				cities.forEach(city => {
					$('<div>', {
						class: 'city-option',
						text: city,
						css: optionStyle,
						mousedown: function(e) {
							e.preventDefault();
							e.stopPropagation();
							processingSelection = true;
							cityFieldTouched = true;
							setCity(city);
							$cityField.trigger('focus');
							$tooltip.hide();
							processingSelection = false;
						}
					}).appendTo($tooltip);
				});

				// Position and show tooltip
				const tooltipTop = $cityField.outerHeight() + 5;
				$tooltip.css({
					top: tooltipTop,
					left: 0
				}).show();
			}
			
			// Function to update city field validation classes
			function updateCityValidation() {
				if ($cityField.val() !== '') {
					const $cityFieldWrapper = $(`.woocommerce-checkout #${type}_city_field`);
					$cityFieldWrapper.removeClass('woocommerce-invalid woocommerce-invalid-required-field');
					$cityFieldWrapper.addClass('woocommerce-validated');
				}
			}
			
			// Show tooltip when city field is active and there are multiple options
			$cityField.on('click.hcAutofill focus.hcAutofill', function() {
				if (processingSelection) return;

				const postcode = $postcodeField.val();
				const cities = surbma_hc_data[postcode];
				
				if (cities && cities.length > 1) {
					updateTooltip(cities);
				}
			});
		}

		// Initialize handlers for both billing and shipping
		['billing', 'shipping'].forEach(type => handlePostcodeCity(type));
	}
});
